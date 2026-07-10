'use client';

import { useRef } from 'react';
import { cn } from '@/lib/utils';

interface Props {
  length?: number;
  value: string;
  onChange: (v: string) => void;
  autoFocus?: boolean;
}

/** Segmented OTP input with paste + arrow support. */
export function OtpInput({ length = 6, value, onChange, autoFocus }: Props) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  const setChar = (i: number, char: string) => {
    const next = value.split('');
    next[i] = char;
    onChange(next.join('').slice(0, length));
  };

  return (
    <div className="flex justify-between gap-2">
      {Array.from({ length }).map((_, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus={autoFocus && i === 0}
          maxLength={1}
          value={value[i] ?? ''}
          onChange={(e) => {
            const char = e.target.value.replace(/\D/g, '').slice(-1);
            if (!char) return setChar(i, '');
            setChar(i, char);
            if (i < length - 1) refs.current[i + 1]?.focus();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Backspace' && !value[i] && i > 0) refs.current[i - 1]?.focus();
            if (e.key === 'ArrowLeft' && i > 0) refs.current[i - 1]?.focus();
            if (e.key === 'ArrowRight' && i < length - 1) refs.current[i + 1]?.focus();
          }}
          onPaste={(e) => {
            e.preventDefault();
            const digits = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
            if (digits) {
              onChange(digits);
              refs.current[Math.min(digits.length, length - 1)]?.focus();
            }
          }}
          className={cn(
            'tnum h-14 w-full rounded-xl border bg-card text-center text-xl font-extrabold shadow-xs outline-none transition-all duration-200 focus-visible:border-primary focus-visible:shadow-focus',
            value[i] ? 'border-primary bg-primary/[0.04] text-foreground' : 'border-input',
          )}
        />
      ))}
    </div>
  );
}
