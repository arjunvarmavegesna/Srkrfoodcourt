'use client';

import { motion } from 'framer-motion';
import { Check, ChefHat, CookingPot, PackageCheck, Receipt } from 'lucide-react';
import { ORDER_TIMELINE, ORDER_STATUS_LABEL, type OrderStatus } from '@srkr/shared';
import { cn } from '@/lib/utils';

const ICONS: Record<string, typeof Check> = {
  RECEIVED: Receipt,
  ACCEPTED: Check,
  PREPARING: CookingPot,
  READY: PackageCheck,
  COLLECTED: ChefHat,
};

export function OrderTimeline({ status }: { status: OrderStatus }) {
  if (status === 'CANCELLED') {
    return (
      <div className="rounded-2xl border border-nonveg/30 bg-nonveg/5 p-4 text-center text-sm font-semibold text-nonveg">
        This order was cancelled.
      </div>
    );
  }

  const currentIndex = ORDER_TIMELINE.indexOf(status as (typeof ORDER_TIMELINE)[number]);

  return (
    <div className="relative">
      {ORDER_TIMELINE.map((step, i) => {
        const Icon = ICONS[step] ?? Check;
        const done = i < currentIndex;
        const active = i === currentIndex;
        const isLast = i === ORDER_TIMELINE.length - 1;

        return (
          <div key={step} className="relative flex gap-4 pb-7 last:pb-0">
            {/* connector */}
            {!isLast && (
              <div className="absolute left-5 top-10 h-full w-0.5 -translate-x-1/2 bg-border">
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: done ? '100%' : '0%' }}
                  transition={{ duration: 0.4 }}
                  className="w-full brand-gradient"
                />
              </div>
            )}

            <div
              className={cn(
                'relative grid h-10 w-10 shrink-0 place-items-center rounded-full border-2 transition-colors',
                done && 'border-transparent brand-gradient text-white',
                active && 'border-primary bg-primary/10 text-primary',
                !done && !active && 'border-border bg-card text-muted-foreground',
              )}
            >
              {active && (
                <motion.span
                  className="absolute inset-0 rounded-full bg-primary/30"
                  animate={{ scale: [1, 1.5], opacity: [0.6, 0] }}
                  transition={{ duration: 1.4, repeat: Infinity }}
                />
              )}
              <Icon className="h-5 w-5" />
            </div>

            <div className="pt-1.5">
              <p className={cn('text-sm font-bold', active && 'text-primary', !done && !active && 'text-muted-foreground')}>
                {ORDER_STATUS_LABEL[step]}
              </p>
              {active && <p className="text-xs text-muted-foreground">In progress…</p>}
              {done && <p className="text-xs text-veg">Done</p>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
