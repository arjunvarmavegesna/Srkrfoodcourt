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

function fireConfetti() {
  const end = Date.now() + 800;
  const colors = ['#f4511e', '#e91e63', '#ffc107', '#ffffff'];
  (function frame() {
    confetti({ particleCount: 4, angle: 60, spread: 60, origin: { x: 0 }, colors });
    confetti({ particleCount: 4, angle: 120, spread: 60, origin: { x: 1 }, colors });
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

  // Poll as a fallback; WebSocket gives instant updates.
  const { data: order, isLoading } = useOrder(id, { refetchInterval: 15_000 });
  const prevStatus = useRef<OrderStatus | null>(null);

  // request notification permission once
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => undefined);
    }
  }, []);

  // live updates via socket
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

  // celebrate when ready
  useEffect(() => {
    if (!order) return;
    if (prevStatus.current && prevStatus.current !== order.status && order.status === 'READY') {
      fireConfetti();
      notify('🎉 Your order is ready!', `Token ${order.tokenNumber} — collect it at the counter.`);
    }
    prevStatus.current = order.status;
  }, [order]);

  if (isLoading || !order) {
    return (
      <div className="container space-y-4 py-10">
        <Skeleton className="h-40 w-full rounded-3xl" />
        <Skeleton className="h-64 w-full rounded-3xl" />
      </div>
    );
  }

  const ready = order.status === 'READY';

  return (
    <div className="min-h-dvh pb-10">
      {/* Success / token hero */}
      <section className="relative overflow-hidden brand-gradient px-4 pb-10 pt-12 text-white">
        <div className="container text-center">
          <AnimatePresence>
            {isNew && (
              <motion.div
                initial={{ scale: 0, rotate: -20 }}
                animate={{ scale: 1, rotate: 0 }}
                className="mx-auto mb-2 grid h-14 w-14 place-items-center rounded-2xl bg-white/20 backdrop-blur"
              >
                <PartyPopper className="h-7 w-7" />
              </motion.div>
            )}
          </AnimatePresence>
          <p className="text-sm font-medium text-white/80">
            {isNew ? 'Payment successful · Order placed' : `Order ${order.orderNumber}`}
          </p>

          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="mx-auto mt-3 w-fit rounded-3xl bg-white/15 px-8 py-4 backdrop-blur"
          >
            <p className="text-xs uppercase tracking-widest text-white/70">Your Token</p>
            <p className="font-display text-6xl font-extrabold leading-none">{order.tokenNumber}</p>
          </motion.div>

          <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-sm font-semibold backdrop-blur">
            <Clock className="h-4 w-4" />
            {ready ? 'Ready for pickup!' : `Est. ${order.estimatedMins} mins`}
          </div>
        </div>
      </section>

      <main className="container -mt-6 space-y-4">
        {ready && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-3 rounded-2xl border border-veg/30 bg-veg/10 p-4 shadow-card"
          >
            <span className="text-3xl">🎉</span>
            <div>
              <p className="font-bold text-veg">Your order is ready!</p>
              <p className="text-sm text-muted-foreground">Show token {order.tokenNumber} at the pickup counter.</p>
            </div>
          </motion.div>
        )}

        <div className="rounded-3xl border border-border bg-card p-5 shadow-card">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-extrabold">Order Status</h2>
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
                <span className="text-muted-foreground">{it.quantity} × {it.name}</span>
                <span>{formatINR(it.unitPrice * it.quantity)}</span>
              </div>
            ))}
          </div>
          <div className="my-3 border-t border-dashed border-border" />
          <Row label="Subtotal" value={formatINR(order.subtotal)} />
          <Row label="GST" value={formatINR(order.gst)} />
          {order.discount > 0 && <Row label="Discount" value={`- ${formatINR(order.discount)}`} green />}
          <div className="mt-1 flex justify-between text-base font-bold">
            <span>Total paid</span><span>{formatINR(order.total)}</span>
          </div>
        </div>

        <div className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
          <Bell className="h-3.5 w-3.5" /> We&apos;ll notify you the moment it&apos;s ready.
        </div>

        <Link href="/">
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
      <span className={green ? 'font-semibold text-veg' : ''}>{value}</span>
    </div>
  );
}
