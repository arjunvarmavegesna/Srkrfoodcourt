'use client';

import { motion } from 'framer-motion';
import { Check, ChefHat, Clock, PackageCheck, Play } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatINR, type Order, type OrderStatus } from '@srkr/shared';
import { cn } from '@/lib/utils';

interface Props {
  order: Order;
  onAdvance: (orderId: string, status: OrderStatus) => void;
  pending?: boolean;
}

const ACTION: Record<string, { label: string; next: OrderStatus; icon: typeof Check } | undefined> = {
  RECEIVED: { label: 'Accept Order', next: 'ACCEPTED', icon: Check },
  ACCEPTED: { label: 'Start Cooking', next: 'PREPARING', icon: Play },
  PREPARING: { label: 'Mark Ready', next: 'READY', icon: PackageCheck },
  READY: { label: 'Mark Collected', next: 'COLLECTED', icon: ChefHat },
};

function useElapsedSeconds(sinceISO: string): number {
  const [, force] = useState(0);
  useEffect(() => {
    const t = setInterval(() => force((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, []);
  return Math.max(0, Math.floor((Date.now() - new Date(sinceISO).getTime()) / 1000));
}

export function KitchenOrderCard({ order, onAdvance, pending }: Props) {
  const elapsed = useElapsedSeconds(order.createdAt);
  const mins = Math.floor(elapsed / 60);
  const secs = elapsed % 60;
  const overdue = mins >= order.estimatedMins && order.status !== 'READY';
  const ready = order.status === 'READY';
  const action = ACTION[order.status];

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 320, damping: 28 }}
      className={cn(
        'flex flex-col overflow-hidden rounded-2xl border-2 bg-zinc-900 text-zinc-100 shadow-xl',
        ready ? 'border-emerald-500/70' : overdue ? 'border-red-500/80' : 'border-zinc-700',
        overdue && 'animate-pulse-slow',
      )}
    >
      {/* header */}
      <div className="flex items-center justify-between gap-2 border-b border-zinc-800 bg-zinc-950/60 px-4 py-3">
        <div className="flex items-center gap-3">
          <span
            className={cn(
              'grid h-12 w-12 shrink-0 place-items-center rounded-xl font-display text-2xl font-extrabold',
              ready ? 'bg-emerald-500 text-zinc-950' : 'bg-primary text-primary-foreground',
            )}
          >
            {order.tokenNumber}
          </span>
          <div className="leading-tight">
            <p className="text-sm font-bold">{order.orderNumber}</p>
            <p className="text-xs text-zinc-400">{order.customerName}</p>
          </div>
        </div>
        <div
          className={cn(
            'flex items-center gap-1 rounded-lg px-2.5 py-1 text-sm font-bold tabular-nums',
            overdue ? 'bg-red-500/20 text-red-300' : 'bg-zinc-800 text-zinc-300',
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
              <span className="font-display text-lg font-extrabold text-amber-400">{it.quantity}×</span>
              <span className="text-base font-semibold leading-tight">{it.name}</span>
            </div>
            {it.note && (
              <p className="ml-7 text-sm font-medium italic text-amber-300/90">↳ {it.note}</p>
            )}
          </div>
        ))}
      </div>

      {/* footer / action */}
      <div className="border-t border-zinc-800 px-4 py-3">
        <div className="mb-2 flex items-center justify-between text-xs text-zinc-400">
          <span>{order.items.reduce((n, i) => n + i.quantity, 0)} items</span>
          <span>{formatINR(order.total)}</span>
        </div>
        {action && (
          <button
            onClick={() => onAdvance(order.id, action.next)}
            disabled={pending}
            className={cn(
              'flex h-12 w-full items-center justify-center gap-2 rounded-xl text-base font-bold transition active:scale-[0.98] disabled:opacity-50',
              ready
                ? 'bg-emerald-500 text-zinc-950 hover:bg-emerald-400'
                : 'bg-primary text-primary-foreground hover:bg-primary/92',
            )}
          >
            <action.icon className="h-5 w-5" />
            {action.label}
          </button>
        )}
      </div>
    </motion.div>
  );
}
