'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Lock, PackageCheck, RotateCcw, ShieldCheck, XCircle } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { formatINR, type Order } from '@srkr/shared';
import { OtpPad } from '@/components/otp-pad';
import { Button } from '@/components/ui/button';
import { ApiError } from '@/lib/api';
import { useAdvanceStatus, useVerifyPickup } from '@/lib/queries';
import { useRequireRole } from '@/hooks/use-require-role';

export default function PickupPage() {
  const { ready } = useRequireRole(['CASHIER', 'ADMIN', 'SUPER_ADMIN']);
  const [otp, setOtp] = useState('');
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);

  const verify = useVerifyPickup();
  const advance = useAdvanceStatus();

  if (!ready) return null;

  const doVerify = async (code: string) => {
    try {
      const o = await verify.mutateAsync(code);
      setOrder(o);
      setError(null);
      setLocked(false);
    } catch (e) {
      const msg = e instanceof ApiError ? e.message : 'Verification failed';
      setError(msg);
      setLocked(e instanceof ApiError && e.status === 429);
      setOtp('');
    }
  };

  const complete = async () => {
    if (!order) return;
    try {
      await advance.mutateAsync({ orderId: order.id, status: 'COLLECTED' });
      toast.success(`Token ${order.tokenNumber} handed over ✅`);
      reset();
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'Could not complete order');
    }
  };

  const reset = () => {
    setOrder(null);
    setOtp('');
    setError(null);
    setLocked(false);
  };

  return (
    <div className="grid min-h-[calc(100dvh-3.5rem)] place-items-center px-4 py-8 md:min-h-dvh">
      <div className="w-full max-w-md">
        <AnimatePresence mode="wait">
          {!order ? (
            <motion.div
              key="entry"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="rounded-3xl border border-border bg-surface p-6 shadow-card sm:p-8"
            >
              <div className="mb-6 text-center">
                <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-primary/12 text-primary">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <h1 className="text-xl font-extrabold tracking-tight">Enter Pickup OTP</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  Ask the student for the 4-digit code on their order.
                </p>
              </div>

              <OtpPad
                value={otp}
                onChange={(v) => {
                  setOtp(v);
                  if (error) setError(null);
                }}
                disabled={verify.isPending || locked}
                error={!!error}
                onComplete={doVerify}
              />

              <AnimatePresence>
                {error && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className={`mt-5 flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold ${
                      locked ? 'bg-warning/12 text-warning' : 'bg-danger/10 text-danger'
                    }`}
                  >
                    {locked ? <Lock className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                    {error}
                  </motion.div>
                )}
              </AnimatePresence>

              <Button
                onClick={() => doVerify(otp)}
                loading={verify.isPending}
                disabled={otp.length < 4 || locked}
                size="xl"
                className="mt-6 w-full"
              >
                Verify
              </Button>
            </motion.div>
          ) : (
            <motion.div
              key="verified"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="overflow-hidden rounded-3xl border border-success/30 bg-surface shadow-card"
            >
              <div className="flex items-center gap-3 bg-success/10 px-6 py-5">
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 16 }}
                  className="grid h-11 w-11 place-items-center rounded-full bg-success text-white"
                >
                  <CheckCircle2 className="h-6 w-6" />
                </motion.span>
                <div>
                  <p className="text-lg font-extrabold text-success">Order verified</p>
                  <p className="text-sm text-muted-foreground">Hand over the food to the student.</p>
                </div>
              </div>

              <div className="space-y-5 p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Token</p>
                    <p className="font-mono text-3xl font-extrabold tnum">{order.tokenNumber}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Customer</p>
                    <p className="text-lg font-bold">{order.customerName}</p>
                  </div>
                </div>

                <div className="rounded-xl border border-border">
                  {order.items.map((it, i) => (
                    <div
                      key={it.id}
                      className={`flex items-center justify-between px-4 py-2.5 text-sm ${
                        i > 0 ? 'border-t border-border' : ''
                      }`}
                    >
                      <span className="font-medium">
                        {it.name} <span className="text-muted-foreground">×{it.quantity}</span>
                      </span>
                      <span className="font-semibold tnum">{formatINR(it.unitPrice * it.quantity)}</span>
                    </div>
                  ))}
                  <div className="flex items-center justify-between border-t border-border bg-muted/40 px-4 py-2.5">
                    <span className="text-sm font-bold">Amount</span>
                    <span className="text-lg font-extrabold tnum">{formatINR(order.total)}</span>
                  </div>
                </div>

                <div className="flex gap-3">
                  <Button onClick={reset} variant="outline" size="lg" className="flex-1">
                    <RotateCcw className="h-4 w-4" /> New
                  </Button>
                  <Button
                    onClick={complete}
                    loading={advance.isPending}
                    variant="success"
                    size="lg"
                    className="flex-[2]"
                  >
                    <PackageCheck className="h-5 w-5" /> Mark Completed
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
