'use client';

import { motion } from 'framer-motion';
import { Check, Clock, PackageCheck, Play } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatINR, type Order, type OrderStatus } from '@srkr/shared';
import { cn } from '@/lib/utils';

interface Props {
  order: Order;
  onAdvance: (orderId: string, status: OrderStatus) => void;
  pending?: boolean;
}

/** Kitchen never marks COLLECTED — pickup is verified by the billing clerk (OTP). */
const ACTION: Partial<Record<OrderStatus, { label: string; next: OrderStatus; icon: typeof Check }>> = {
  RECEIVED: { label: 'Accept order', next: 'ACCEPTED', icon: Check },
  ACCEPTED: { label: 'Start cooking', next: 'PREPARING', icon: Play },
  PREPARING: { label: 'Mark ready', next: 'READY', icon: PackageCheck },
};

function useElapsedSeconds(sinceISO: string): number {
  const [, force] = useState(0);
  useEffect(() => {
    const t = setInterval(() => force((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, []);
  return Math.max(0, Math.floor((Date.now() - new Date(sinceISO).getTime()) / 1000));
}

export function KitchenCard({ order, onAdvance, pending }: Props) {
  const elapsed = useElapsedSeconds(order.createdAt);
  const mins = Math.floor(elapsed / 60);
  const secs = elapsed % 60;
  const ready = order.status === 'READY';
  const overdue = mins >= order.estimatedMins && !ready;
  const action = ACTION[order.status];

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 320, damping: 28 }}
      className={cn(
        'flex flex-col overflow-hidden rounded-2xl border-2 bg-surface shadow-card',
        ready ? 'border-success/70' : overdue ? 'border-danger/80' : 'border-border',
      )}
    >
      {/* header */}
      <div className="flex items-center justify-between gap-2 border-b border-border bg-muted/40 px-4 py-3">
        <div className="flex items-center gap-3">
          <span
            className={cn(
              'grid h-12 w-12 shrink-0 place-items-center rounded-xl font-mono text-2xl font-extrabold tnum',
              ready ? 'bg-success text-white' : 'bg-primary text-primary-foreground',
            )}
          >
            {order.tokenNumber}
          </span>
          <div className="leading-tight">
            <p className="text-sm font-bold">{order.orderNumber}</p>
            <p className="text-xs text-muted-foreground">{order.customerName}</p>
          </div>
        </div>
        <div
          className={cn(
            'flex items-center gap-1 rounded-lg px-2.5 py-1 text-sm font-bold tnum',
            overdue ? 'animate-pulse bg-danger/15 text-danger' : 'bg-muted text-muted-foreground',
          )}
        >
          <Clock className="h-4 w-4" />
          {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
        </div>
      </div>

      {/* items */}
      <div className="flex-1 space-y-2 px-4 py-3">
        {order.items.map((it) => (
          <div key={it.id}>
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-lg font-extrabold text-primary tnum">{it.quantity}×</span>
              <span className="text-base font-semibold leading-tight">{it.name}</span>
            </div>
            {it.note && (
              <p className="ml-7 text-sm font-medium italic text-warning">↳ {it.note}</p>
            )}
          </div>
        ))}
      </div>

      {/* footer / action */}
      <div className="border-t border-border px-4 py-3">
        <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
          <span>{order.items.reduce((n, i) => n + i.quantity, 0)} items</span>
          <span className="font-semibold">{formatINR(order.total)}</span>
        </div>
        {action ? (
          <button
            onClick={() => onAdvance(order.id, action.next)}
            disabled={pending}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary text-base font-bold text-primary-foreground transition active:scale-[0.98] hover:bg-primary/90 disabled:opacity-50"
          >
            <action.icon className="h-5 w-5" />
            {action.label}
          </button>
        ) : (
          <div className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-success/12 text-base font-bold text-success">
            <PackageCheck className="h-5 w-5" /> Waiting for pickup
          </div>
        )}
      </div>
    </motion.div>
  );
}
