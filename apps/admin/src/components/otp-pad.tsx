'use client';

import { motion } from 'framer-motion';
import { Delete } from 'lucide-react';
import { useEffect } from 'react';
import { cn } from '@/lib/utils';

interface Props {
  value: string;
  onChange: (v: string) => void;
  length?: number;
  disabled?: boolean;
  error?: boolean;
  onComplete?: (v: string) => void;
}

/** Large numeric-keypad OTP entry, built for a counter touchscreen. */
export function OtpPad({ value, onChange, length = 4, disabled, error, onComplete }: Props) {
  const push = (d: string) => {
    if (disabled || value.length >= length) return;
    const next = (value + d).slice(0, length);
    onChange(next);
    if (next.length === length) onComplete?.(next);
  };
  const back = () => !disabled && onChange(value.slice(0, -1));

  // physical keyboard support
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (disabled) return;
      if (/^\d$/.test(e.key)) push(e.key);
      else if (e.key === 'Backspace') back();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'back'];

  return (
    <div className="w-full">
      {/* cells */}
      <motion.div
        animate={error ? { x: [0, -8, 8, -6, 6, 0] } : {}}
        transition={{ duration: 0.4 }}
        className="mb-8 flex justify-center gap-3"
      >
        {Array.from({ length }).map((_, i) => {
          const filled = i < value.length;
          const active = i === value.length && !disabled;
          return (
            <div
              key={i}
              className={cn(
                'grid h-20 w-16 place-items-center rounded-2xl border-2 text-4xl font-extrabold tnum transition-colors sm:h-24 sm:w-20',
                error
                  ? 'border-danger bg-danger/5 text-danger'
                  : filled
                    ? 'border-primary bg-primary/5 text-foreground'
                    : active
                      ? 'border-primary/60 bg-surface'
                      : 'border-border bg-surface text-muted-foreground',
              )}
            >
              {value[i] ?? ''}
              {active && !filled && (
                <motion.span
                  className="h-8 w-0.5 rounded-full bg-primary"
                  animate={{ opacity: [1, 0, 1] }}
                  transition={{ duration: 1.1, repeat: Infinity }}
                />
              )}
            </div>
          );
        })}
      </motion.div>

      {/* keypad */}
      <div className="mx-auto grid max-w-xs grid-cols-3 gap-2.5">
        {keys.map((k, i) => {
          if (k === '') return <div key={i} />;
          if (k === 'back') {
            return (
              <button
                key={i}
                onClick={back}
                disabled={disabled || value.length === 0}
                className="grid h-16 place-items-center rounded-xl text-muted-foreground transition active:scale-95 hover:bg-muted disabled:opacity-40"
                aria-label="Delete"
              >
                <Delete className="h-6 w-6" />
              </button>
            );
          }
          return (
            <button
              key={i}
              onClick={() => push(k)}
              disabled={disabled}
              className="grid h-16 place-items-center rounded-xl border border-border bg-surface text-2xl font-bold tnum shadow-xs transition active:scale-95 hover:bg-muted disabled:opacity-40"
            >
              {k}
            </button>
          );
        })}
      </div>
    </div>
  );
}
