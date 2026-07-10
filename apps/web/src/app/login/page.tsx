'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Phone, ShieldCheck } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { PHONE_REGEX } from '@srkr/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { OtpInput } from '@/components/otp-input';
import { LogoMark } from '@/components/logo';
import { useRequestOtp, useVerifyOtp } from '@/lib/queries';
import { ApiError } from '@/lib/api';
import { useAuthStore } from '@/store/auth';

function LoginInner() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get('next') || '/';

  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [seconds, setSeconds] = useState(0);

  const requestOtp = useRequestOtp();
  const verifyOtp = useVerifyOtp();
  const setSession = useAuthStore((s) => s.setSession);
  const authed = useAuthStore((s) => s.accessToken);

  useEffect(() => {
    if (authed) router.replace(next);
  }, [authed, next, router]);

  useEffect(() => {
    if (seconds <= 0) return;
    const t = setInterval(() => setSeconds((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, [seconds]);

  const sendOtp = async () => {
    if (!PHONE_REGEX.test(phone)) return toast.error('Enter a valid 10-digit mobile number');
    try {
      const res = await requestOtp.mutateAsync(phone);
      setStep('otp');
      setSeconds(30);
      if (res.devCode) {
        setCode(res.devCode);
        toast.info(`OTP: ${res.devCode}`, { duration: 8000 });
      } else toast.success('OTP sent on WhatsApp');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'Failed to send OTP');
    }
  };

  const verify = async () => {
    if (code.length < 4) return;
    try {
      const result = await verifyOtp.mutateAsync({ phone, code });
      setSession(result);
      toast.success(`Welcome${result.user.name ? `, ${result.user.name}` : ''}! 🎉`);
      router.replace(next);
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'Verification failed');
      setCode('');
    }
  };

  return (
    <div className="relative grid min-h-dvh place-items-center overflow-hidden px-5">
      {/* one restrained warm glow */}
      <div className="pointer-events-none absolute -top-32 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-primary/10 blur-3xl" />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="relative w-full max-w-sm rounded-3xl border border-border bg-card p-6 shadow-card"
      >
        <div className="mb-7 text-center">
          <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-btn">
            <LogoMark className="h-3/5 w-3/5" />
          </div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight">SRKR Food Court</h1>
          <p className="mt-0.5 text-sm text-muted-foreground">Good Food. Great Mood.</p>
        </div>

        <AnimatePresence mode="wait">
          {step === 'phone' ? (
            <motion.div
              key="phone"
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.25 }}
              className="space-y-4"
            >
              <div>
                <label className="mb-1.5 block text-sm font-semibold">Mobile number</label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 flex -translate-y-1/2 items-center gap-1 text-sm font-semibold text-muted-foreground">
                    <Phone className="h-4 w-4" /> +91
                  </span>
                  <Input
                    type="tel"
                    inputMode="numeric"
                    placeholder="98765 43210"
                    value={phone}
                    maxLength={10}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    onKeyDown={(e) => e.key === 'Enter' && sendOtp()}
                    className="pl-[4.75rem] text-base font-semibold tracking-wide"
                    autoFocus
                  />
                </div>
              </div>
              <Button onClick={sendOtp} loading={requestOtp.isPending} className="w-full" size="lg">
                Send OTP <ArrowRight className="h-4 w-4" />
              </Button>
              <p className="text-center text-xs text-muted-foreground">
                We’ll send a one-time code to your WhatsApp.
              </p>
            </motion.div>
          ) : (
            <motion.div
              key="otp"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 16 }}
              transition={{ duration: 0.25 }}
              className="space-y-4"
            >
              <div className="flex items-center justify-center gap-1.5 text-sm text-muted-foreground">
                <ShieldCheck className="h-4 w-4 text-success" />
                Code sent to +91 {phone}
              </div>
              <OtpInput value={code} onChange={setCode} autoFocus />
              <Button
                onClick={verify}
                loading={verifyOtp.isPending}
                disabled={code.length < 4}
                className="w-full"
                size="lg"
              >
                Verify & Continue
              </Button>
              <div className="flex items-center justify-between text-xs">
                <button
                  onClick={() => setStep('phone')}
                  className="font-bold text-muted-foreground hover:text-foreground"
                >
                  ← Change number
                </button>
                <button
                  onClick={sendOtp}
                  disabled={seconds > 0}
                  className="font-bold text-primary disabled:text-muted-foreground"
                >
                  {seconds > 0 ? `Resend in ${seconds}s` : 'Resend OTP'}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginInner />
    </Suspense>
  );
}
