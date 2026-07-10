'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Clock, Search, TrendingUp, X } from 'lucide-react';
import { useCallbackRef } from '@/hooks/use-callback-ref';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

const RECENT_KEY = 'srkr-recent-searches';
const MAX_RECENT = 5;

function loadRecent(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    return raw ? (JSON.parse(raw) as string[]).slice(0, MAX_RECENT) : [];
  } catch {
    return [];
  }
}

interface Props {
  value: string;
  onChange: (v: string) => void;
  popular?: string[];
  placeholder?: string;
}

/**
 * Premium instant-search field with an animated focus state and a panel of
 * recent + popular searches. 52px tall, soft shadow, subtle border.
 */
export function SearchBar({ value, onChange, popular = [], placeholder }: Props) {
  const [focused, setFocused] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const onChangeRef = useCallbackRef(onChange);

  useEffect(() => setRecent(loadRecent()), []);

  // close the panel on outside click
  useEffect(() => {
    if (!focused) return;
    const onDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setFocused(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [focused]);

  const commit = (term: string) => {
    const t = term.trim();
    if (!t) return;
    const next = [t, ...recent.filter((r) => r.toLowerCase() !== t.toLowerCase())].slice(0, MAX_RECENT);
    setRecent(next);
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  const pick = (term: string) => {
    onChangeRef(term);
    commit(term);
    setFocused(false);
    inputRef.current?.blur();
  };

  const clearRecent = () => {
    setRecent([]);
    try {
      localStorage.removeItem(RECENT_KEY);
    } catch {
      /* ignore */
    }
  };

  const showPanel = focused && (recent.length > 0 || popular.length > 0);

  return (
    <div ref={wrapRef} className="relative">
      <motion.div
        animate={{ scale: focused ? 1.01 : 1 }}
        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
        className={cn(
          'relative flex h-13 items-center rounded-xl border bg-card transition-shadow duration-200',
          focused ? 'border-primary shadow-focus' : 'border-border shadow-soft',
        )}
      >
        <Search
          className={cn(
            'pointer-events-none absolute left-4 h-[1.15rem] w-[1.15rem] transition-colors',
            focused ? 'text-primary' : 'text-muted-foreground',
          )}
        />
        <input
          ref={inputRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              commit(value);
              setFocused(false);
              inputRef.current?.blur();
            }
            if (e.key === 'Escape') {
              setFocused(false);
              inputRef.current?.blur();
            }
          }}
          placeholder={placeholder ?? 'Search biryani, dosa, coffee…'}
          aria-label="Search the menu"
          className="h-full w-full bg-transparent pl-12 pr-12 text-[15px] outline-none placeholder:text-muted-foreground"
        />
        <AnimatePresence>
          {value && (
            <motion.button
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.6 }}
              onClick={() => {
                onChange('');
                inputRef.current?.focus();
              }}
              className="absolute right-3 grid h-7 w-7 place-items-center rounded-full bg-muted text-muted-foreground transition active:scale-90"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </motion.button>
          )}
        </AnimatePresence>
      </motion.div>

      <AnimatePresence>
        {showPanel && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.99 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-x-0 top-[calc(100%+0.5rem)] z-50 overflow-hidden rounded-2xl border border-border bg-card p-2 shadow-pop"
          >
            {recent.length > 0 && (
              <div className="mb-1">
                <div className="flex items-center justify-between px-2 py-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                    Recent
                  </span>
                  <button
                    onClick={clearRecent}
                    className="text-[11px] font-semibold text-muted-foreground hover:text-foreground"
                  >
                    Clear
                  </button>
                </div>
                {recent.map((r) => (
                  <button
                    key={r}
                    onClick={() => pick(r)}
                    className="flex w-full items-center gap-2.5 rounded-xl px-2 py-2 text-left text-sm font-medium transition-colors hover:bg-muted"
                  >
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    {r}
                  </button>
                ))}
              </div>
            )}

            {popular.length > 0 && (
              <div>
                <div className="px-2 py-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                    Popular right now
                  </span>
                </div>
                <div className="flex flex-wrap gap-2 p-1.5">
                  {popular.map((p) => (
                    <button
                      key={p}
                      onClick={() => pick(p)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-[13px] font-semibold text-foreground transition active:scale-95 hover:bg-secondary"
                    >
                      <TrendingUp className="h-3.5 w-3.5 text-primary" />
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
