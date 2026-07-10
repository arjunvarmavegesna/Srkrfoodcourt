'use client';

import { motion } from 'framer-motion';
import { ArrowLeft, Lock, Tag, User2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { formatINR, GST_RATE } from '@srkr/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ApiError } from '@/lib/api';
import { isMockPayments } from '@/lib/config';
import { openRazorpay } from '@/lib/razorpay';
import { useCreateOrder, useCreatePayment, useVerifyPayment } from '@/lib/queries';
import { useRequireAuth } from '@/hooks/use-require-auth';
import { useAuthStore } from '@/store/auth';
import { useCartStore } from '@/store/cart';

export default function CheckoutPage() {
  const router = useRouter();
  const { ready, authed } = useRequireAuth();
  const user = useAuthStore((s) => s.user);
  const lines = useCartStore((s) => s.lines);
  const clearCart = useCartStore((s) => s.clear);

  const [name, setName] = useState(user?.name ?? '');
  const [coupon, setCoupon] = useState('');
  const [processing, setProcessing] = useState(false);

  const createOrder = useCreateOrder();
  const createPayment = useCreatePayment();
  const verifyPayment = useVerifyPayment();

  const subtotal = lines.reduce((sum, l) => sum + l.product.price * l.quantity, 0);
  const gst = Math.round(subtotal * GST_RATE);
  const total = subtotal + gst;

  if (!ready || !authed) return null;
  if (lines.length === 0) {
    router.replace('/');
    return null;
  }

  const pay = async () => {
    if (name.trim().length < 2) return toast.error('Please enter your name');
    setProcessing(true);
    try {
      const order = await createOrder.mutateAsync({
        customerName: name.trim(),
        items: lines.map((l) => ({ productId: l.product.id, quantity: l.quantity, note: l.note })),
        couponCode: coupon.trim() || undefined,
      });

      const rzpOrder = await createPayment.mutateAsync(order.id);

      if (isMockPayments) {
        await verifyPayment.mutateAsync({
          orderId: order.id,
          razorpayOrderId: rzpOrder.razorpayOrderId,
          razorpayPaymentId: `pay_mock_${order.orderNumber}`,
          razorpaySignature: 'mock',
        });
      } else {
        const res = await openRazorpay(rzpOrder, { name: name.trim(), contact: user?.phone ?? '' });
        await verifyPayment.mutateAsync({
          orderId: order.id,
          razorpayOrderId: res.razorpay_order_id,
          razorpayPaymentId: res.razorpay_payment_id,
          razorpaySignature: res.razorpay_signature,
        });
      }

      clearCart();
      router.replace(`/order/${order.id}?new=1`);
    } catch (e) {
      const msg = e instanceof ApiError || e instanceof Error ? e.message : 'Payment failed';
      if (msg !== 'Payment cancelled') toast.error(msg);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="min-h-dvh pb-40">
      <header className="sticky top-0 z-40 border-b border-border/60 glass">
        <div className="container flex h-14 items-center gap-3">
          <button
            onClick={() => router.back()}
            className="grid h-10 w-10 place-items-center rounded-full border border-border bg-card shadow-xs transition active:scale-90"
            aria-label="Back"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h1 className="font-display text-lg font-extrabold tracking-tight">Checkout</h1>
        </div>
      </header>

      <motion.main
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="container space-y-4 py-4"
      >
        {/* Your details */}
        <section className="rounded-2xl border border-border bg-card p-4 shadow-soft">
          <h2 className="mb-3 flex items-center gap-1.5 text-sm font-bold">
            <User2 className="h-4 w-4 text-primary" /> Your details
          </h2>
          <label className="mb-1.5 block text-xs font-semibold text-muted-foreground">Name for the order</label>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Arjun"
            autoFocus={!name}
          />
          <p className="mt-2 text-xs text-muted-foreground">
            Pickup with token · +91 {user?.phone}
          </p>
        </section>

        {/* Coupon */}
        <section className="rounded-2xl border border-border bg-card p-4 shadow-soft">
          <h2 className="mb-3 flex items-center gap-1.5 text-sm font-bold">
            <Tag className="h-4 w-4 text-primary" /> Coupon
          </h2>
          <Input
            value={coupon}
            onChange={(e) => setCoupon(e.target.value.toUpperCase())}
            placeholder="Enter code (e.g. SRKR20)"
            className="uppercase tracking-wide"
          />
        </section>

        {/* Order summary */}
        <section className="rounded-2xl border border-border bg-card p-4 shadow-soft">
          <h2 className="mb-3 text-sm font-bold">Order summary</h2>
          <div className="space-y-1.5">
            {lines.map((l) => (
              <div key={l.product.id} className="flex justify-between text-sm">
                <span className="text-muted-foreground">
                  {l.quantity} × {l.product.name}
                </span>
                <span className="font-semibold tnum">{formatINR(l.product.price * l.quantity)}</span>
              </div>
            ))}
          </div>
          <div className="my-3 border-t border-dashed border-border" />
          <div className="flex justify-between py-0.5 text-sm text-muted-foreground">
            <span>Subtotal</span>
            <span className="tnum">{formatINR(subtotal)}</span>
          </div>
          <div className="flex justify-between py-0.5 text-sm text-muted-foreground">
            <span>GST ({Math.round(GST_RATE * 100)}%)</span>
            <span className="tnum">{formatINR(gst)}</span>
          </div>
          <div className="mt-1.5 flex justify-between text-base font-extrabold">
            <span>To pay</span>
            <span className="tnum">{formatINR(total)}</span>
          </div>
        </section>
      </motion.main>

      <div className="fixed inset-x-0 bottom-0 z-50 border-t border-border glass px-5 pb-[max(0.85rem,env(safe-area-inset-bottom))] pt-3">
        <div className="container">
          <Button onClick={pay} loading={processing} className="h-13 w-full" size="lg">
            <Lock className="h-4 w-4" /> Pay {formatINR(total)}
          </Button>
          {isMockPayments && (
            <p className="mt-1.5 text-center text-[11px] text-muted-foreground">
              Dev mode — payment is simulated (no Razorpay key set).
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
