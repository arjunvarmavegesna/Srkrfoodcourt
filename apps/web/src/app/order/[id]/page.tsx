'use client';

import confetti from 'canvas-confetti';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, Clock, PartyPopper, ShoppingBag } from 'lucide-react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  formatINR,
  ORDER_STATUS_LABEL,
  WS_EVENTS,
  type Order,
  type OrderStatus,
  type OrderUpdate,
} from '@srkr/shared';
import { OrderTimeline } from '@/components/order-timeline';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { useOrder } from '@/lib/queries';
import { getSocket } from '@/lib/socket';
import { cn } from '@/lib/utils';

function fireConfetti() {
  const end = Date.now() + 900;
  const colors = ['#FF6B00', '#FFD54F', '#22C55E', '#ffffff'];
  (function frame() {
    confetti({ particleCount: 4, angle: 60, spread: 62, origin: { x: 0 }, colors, scalar: 0.9 });
    confetti({ particleCount: 4, angle: 120, spread: 62, origin: { x: 1 }, colors, scalar: 0.9 });
    if (Date.now() < end) requestAnimationFrame(frame);
  })();
}

function notify(title: string, body: string) {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission === 'granted') new Notification(title, { body, icon: '/icon.png' });
}

export default function OrderPage() {
  const { id } = useParams<{ id: string }>();
  const search = useSearchParams();
  const isNew = search.get('new') === '1';
  const qc = useQueryClient();

  const { data: order, isLoading } = useOrder(id, { refetchInterval: 15_000 });
  const prevStatus = useRef<OrderStatus | null>(null);

  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => undefined);
    }
  }, []);

  useEffect(() => {
    if (!id) return;
    const socket = getSocket();
    const join = () => socket.emit(WS_EVENTS.JOIN_ORDER, id);
    join();
    socket.on('connect', join);

    const onUpdate = (update: OrderUpdate) => {
      if (update.orderId !== id) return;
      qc.setQueryData<Order>(['order', id], (old) =>
        old ? { ...old, status: update.status, estimatedMins: update.estimatedMins } : old,
      );
    };
    socket.on(WS_EVENTS.ORDER_UPDATED, onUpdate);

    return () => {
      socket.off(WS_EVENTS.ORDER_UPDATED, onUpdate);
      socket.off('connect', join);
    };
  }, [id, qc]);

  useEffect(() => {
    if (!order) return;
    if (prevStatus.current && prevStatus.current !== order.status && order.status === 'READY') {
      fireConfetti();
      notify('🎉 Your order is ready!', `Token ${order.tokenNumber} — collect it at the counter.`);
    }
    prevStatus.current = order.status;
  }, [order]);

  useEffect(() => {
    if (isNew) {
      const t = setTimeout(fireConfetti, 250);
      return () => clearTimeout(t);
    }
  }, [isNew]);

  if (isLoading || !order) {
    return (
      <div className="container space-y-4 py-10">
        <Skeleton className="h-52 w-full rounded-3xl" />
        <Skeleton className="h-64 w-full rounded-3xl" />
      </div>
    );
  }

  const ready = order.status === 'READY';
  const cooking = order.status === 'PREPARING' || order.status === 'ACCEPTED';

  return (
    <div className="min-h-dvh pb-12">
      {/* Token hero */}
      <section className="warm-hero relative overflow-hidden px-5 pb-12 pt-12 text-white">
        <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-white/10 blur-2xl" />
        <div className="container relative text-center">
          <AnimatePresence>
            {isNew && (
              <motion.div
                initial={{ scale: 0, rotate: -20 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 300, damping: 18 }}
                className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-white/20 backdrop-blur"
              >
                <PartyPopper className="h-7 w-7" />
              </motion.div>
            )}
          </AnimatePresence>

          <p className="text-sm font-semibold text-white/85">
            {isNew ? 'Payment successful · Order placed' : `Order ${order.orderNumber}`}
          </p>

          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 220, damping: 18 }}
            className="mx-auto mt-4 w-fit rounded-3xl bg-white/15 px-10 py-5 backdrop-blur-md ring-1 ring-white/20"
          >
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/75">Your token</p>
            <p className="font-display text-7xl font-extrabold leading-none tnum">{order.tokenNumber}</p>
          </motion.div>

          <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm font-bold backdrop-blur">
            {ready ? (
              <>🎉 Ready for pickup!</>
            ) : (
              <>
                <Clock className="h-4 w-4" /> Est. {order.estimatedMins} mins
              </>
            )}
          </div>
        </div>
      </section>

      <main className="container -mt-6 space-y-4">
        {order.pickupOtp && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className={cn(
              'flex items-center justify-between gap-3 rounded-3xl border bg-card p-5 shadow-card',
              ready ? 'border-primary ring-2 ring-primary/15' : 'border-border',
            )}
          >
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                Pickup code
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {ready ? 'Show this at the counter now' : 'Show this at the counter to collect'}
              </p>
            </div>
            <div className="flex shrink-0 gap-1.5">
              {order.pickupOtp.split('').map((d, i) => (
                <span
                  key={i}
                  className="grid h-12 w-9 place-items-center rounded-xl bg-secondary font-display text-2xl font-extrabold text-foreground tnum"
                >
                  {d}
                </span>
              ))}
            </div>
          </motion.div>
        )}

        {ready && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-3 rounded-2xl border border-success/30 bg-success/10 p-4 shadow-card"
          >
            <span className="text-3xl">🎉</span>
            <div>
              <p className="font-bold text-success">Your order is ready!</p>
              <p className="text-sm text-muted-foreground">
                Show token {order.tokenNumber} at the pickup counter.
              </p>
            </div>
          </motion.div>
        )}

        {cooking && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-card"
          >
            <div className="relative grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-primary/10 text-2xl">
              {/* steam */}
              <span className="absolute left-1/2 top-1 h-3 w-0.5 -translate-x-3 animate-steam rounded-full bg-primary/40" />
              <span className="absolute left-1/2 top-1 h-3 w-0.5 animate-steam rounded-full bg-primary/40 [animation-delay:0.4s]" />
              <span className="absolute left-1/2 top-1 h-3 w-0.5 translate-x-3 animate-steam rounded-full bg-primary/40 [animation-delay:0.8s]" />
              🍳
            </div>
            <div>
              <p className="font-bold">In the kitchen</p>
              <p className="text-sm text-muted-foreground">Your food is being freshly prepared.</p>
            </div>
          </motion.div>
        )}

        <div className="rounded-3xl border border-border bg-card p-5 shadow-card">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-display text-lg font-extrabold tracking-tight">Order status</h2>
            <span className="rounded-full bg-secondary px-3 py-1 text-xs font-bold">
              {ORDER_STATUS_LABEL[order.status]}
            </span>
          </div>
          <OrderTimeline status={order.status} />
        </div>

        {/* Items + bill */}
        <div className="rounded-3xl border border-border bg-card p-5 shadow-card">
          <h2 className="mb-3 flex items-center gap-2 font-bold">
            <ShoppingBag className="h-4 w-4" /> {order.items.length} item{order.items.length > 1 ? 's' : ''}
          </h2>
          <div className="space-y-2">
            {order.items.map((it) => (
              <div key={it.id} className="flex justify-between text-sm">
                <span className="text-muted-foreground">
                  {it.quantity} × {it.name}
                </span>
                <span className="font-semibold tnum">{formatINR(it.unitPrice * it.quantity)}</span>
              </div>
            ))}
          </div>
          <div className="my-3 border-t border-dashed border-border" />
          <Row label="Subtotal" value={formatINR(order.subtotal)} />
          <Row label="GST" value={formatINR(order.gst)} />
          {order.discount > 0 && <Row label="Discount" value={`- ${formatINR(order.discount)}`} green />}
          <div className="mt-1.5 flex justify-between text-base font-extrabold">
            <span>Total paid</span>
            <span className="tnum">{formatINR(order.total)}</span>
          </div>
        </div>

        <div className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
          <Bell className="h-3.5 w-3.5" /> We’ll notify you the moment it’s ready.
        </div>

        <Link href="/" className="block">
          <Button variant="outline" className="w-full">Order more food</Button>
        </Link>
      </main>
    </div>
  );
}

function Row({ label, value, green }: { label: string; value: string; green?: boolean }) {
  return (
    <div className="flex justify-between py-0.5 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className={green ? 'font-bold text-success tnum' : 'tnum'}>{value}</span>
    </div>
  );
}
