'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Lock, Phone, ShieldCheck } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { PHONE_REGEX } from '@srkr/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useRequestOtp, useVerifyOtp } from '@/lib/queries';
import { LogoMark } from '@/components/logo';
import { ApiError } from '@/lib/api';
import { isStaff, useAuthStore } from '@/store/auth';
import { landingFor } from '@/lib/nav';

function LoginInner() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get('next');

  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');

  const requestOtp = useRequestOtp();
  const verifyOtp = useVerifyOtp();
  const { setSession, accessToken, user } = useAuthStore();

  useEffect(() => {
    if (accessToken && isStaff(user?.role)) router.replace(next || landingFor(user!.role));
  }, [accessToken, user, next, router]);

  const send = async () => {
    if (!PHONE_REGEX.test(phone)) return toast.error('Enter a valid 10-digit number');
    try {
      const res = await requestOtp.mutateAsync(phone);
      setStep('otp');
      if (res.devCode) {
        setCode(res.devCode);
        toast.info(`OTP: ${res.devCode}`, { duration: 8000 });
      }
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'Failed to send code');
    }
  };

  const verify = async () => {
    if (code.length < 4) return;
    try {
      const result = await verifyOtp.mutateAsync({ phone, code });
      if (!isStaff(result.user.role)) {
        toast.error('This is not a staff account.');
        setCode('');
        return;
      }
      setSession(result);
      toast.success('Welcome back 👋');
      router.replace(next || landingFor(result.user.role));
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'Verification failed');
      setCode('');
    }
  };

  return (
    <div className="grid min-h-dvh place-items-center bg-background px-5">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm rounded-2xl border border-border bg-surface p-6 shadow-card"
      >
        <div className="mb-6 flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary text-primary-foreground">
            <LogoMark className="h-3/5 w-3/5" />
          </span>
          <div>
            <h1 className="text-lg font-extrabold tracking-tight">SRKR Admin</h1>
            <p className="text-[13px] text-muted-foreground">Staff sign in</p>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {step === 'phone' ? (
            <motion.div
              key="phone"
              initial={{ opacity: 0, x: -14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -14 }}
              className="space-y-3.5"
            >
              <div>
                <label className="mb-1.5 block text-[13px] font-semibold">Staff mobile number</label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 flex -translate-y-1/2 items-center gap-1 text-sm font-semibold text-muted-foreground">
                    <Phone className="h-4 w-4" /> +91
                  </span>
                  <Input
                    type="tel"
                    inputMode="numeric"
                    placeholder="90000 00001"
                    value={phone}
                    maxLength={10}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    onKeyDown={(e) => e.key === 'Enter' && send()}
                    className="pl-[4.25rem] font-semibold tracking-wide"
                    autoFocus
                  />
                </div>
              </div>
              <Button onClick={send} loading={requestOtp.isPending} size="lg" className="w-full">
                Continue <ArrowRight className="h-4 w-4" />
              </Button>
              <p className="flex items-center justify-center gap-1.5 text-[12px] text-muted-foreground">
                <Lock className="h-3.5 w-3.5" /> Restricted to authorised staff
              </p>
            </motion.div>
          ) : (
            <motion.div
              key="otp"
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 14 }}
              className="space-y-3.5"
            >
              <div className="flex items-center justify-center gap-1.5 text-[13px] text-muted-foreground">
                <ShieldCheck className="h-4 w-4 text-success" /> Code sent to +91 {phone}
              </div>
              <Input
                inputMode="numeric"
                autoFocus
                placeholder="Enter code"
                value={code}
                maxLength={6}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                onKeyDown={(e) => e.key === 'Enter' && verify()}
                className="h-12 text-center text-lg font-extrabold tracking-[0.5em] tnum"
              />
              <Button onClick={verify} loading={verifyOtp.isPending} disabled={code.length < 4} size="lg" className="w-full">
                Verify &amp; sign in
              </Button>
              <button
                onClick={() => setStep('phone')}
                className="w-full text-center text-[12px] font-semibold text-muted-foreground hover:text-foreground"
              >
                ← Change number
              </button>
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
