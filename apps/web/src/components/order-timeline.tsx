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

const HINTS: Record<string, string> = {
  RECEIVED: 'We got your order',
  ACCEPTED: 'The kitchen accepted it',
  PREPARING: 'Your food is being made',
  READY: 'Collect at the counter',
  COLLECTED: 'Enjoy your meal!',
};

export function OrderTimeline({ status }: { status: OrderStatus }) {
  if (status === 'CANCELLED') {
    return (
      <div className="rounded-2xl border border-danger/30 bg-danger/5 p-4 text-center text-sm font-bold text-danger">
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
            {!isLast && (
              <div className="absolute left-5 top-11 h-[calc(100%-1.5rem)] w-0.5 -translate-x-1/2 overflow-hidden rounded-full bg-border">
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: done ? '100%' : '0%' }}
                  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                  className="w-full bg-primary"
                />
              </div>
            )}

            <div
              className={cn(
                'relative grid h-10 w-10 shrink-0 place-items-center rounded-full border-2 transition-colors duration-300',
                done && 'border-transparent bg-primary text-primary-foreground',
                active && 'border-primary bg-primary/10 text-primary',
                !done && !active && 'border-border bg-card text-muted-foreground',
              )}
            >
              {active && (
                <motion.span
                  className="absolute inset-0 rounded-full bg-primary/25"
                  animate={{ scale: [1, 1.6], opacity: [0.6, 0] }}
                  transition={{ duration: 1.6, repeat: Infinity, ease: 'easeOut' }}
                />
              )}
              <Icon className="h-5 w-5" strokeWidth={2.4} />
            </div>

            <div className="pt-1.5">
              <p
                className={cn(
                  'text-sm font-bold transition-colors',
                  active && 'text-primary',
                  !done && !active && 'text-muted-foreground',
                )}
              >
                {ORDER_STATUS_LABEL[step]}
              </p>
              <p className={cn('text-xs', done ? 'font-semibold text-success' : 'text-muted-foreground')}>
                {done ? 'Done' : HINTS[step]}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
