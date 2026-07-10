'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, Bell, Clock, PackageCheck, ShoppingBag } from 'lucide-react';
import { requestNotifyPermission } from '@/lib/notify';
import { useNotifications, type NotifKind } from '@/store/notifications';
import { cn } from '@/lib/utils';

const ICON: Record<NotifKind, typeof Bell> = {
  new: ShoppingBag,
  ready: PackageCheck,
  failed: AlertTriangle,
  delay: Clock,
};
const TONE: Record<NotifKind, string> = {
  new: 'text-primary',
  ready: 'text-success',
  failed: 'text-danger',
  delay: 'text-warning',
};

function ago(at: number): string {
  const s = Math.floor((Date.now() - at) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  return `${Math.floor(s / 3600)}h ago`;
}

export function NotificationsBell() {
  const { items, unread, markRead } = useNotifications();
  const [open, setOpen] = useState(false);
  const [perm, setPerm] = useState<NotificationPermission>('default');
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) setPerm(Notification.permission);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    markRead();
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open, markRead]);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="relative grid h-9 w-9 place-items-center rounded-lg border border-border text-muted-foreground transition hover:bg-muted hover:text-foreground"
        aria-label="Notifications"
      >
        <Bell className="h-[1.1rem] w-[1.1rem]" />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-danger px-1 text-[10px] font-extrabold text-white tnum">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="absolute right-0 top-[calc(100%+0.5rem)] z-50 w-80 overflow-hidden rounded-xl border border-border bg-surface shadow-pop"
          >
            <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
              <span className="text-sm font-bold">Notifications</span>
            </div>

            {perm !== 'granted' && (
              <button
                onClick={() => requestNotifyPermission().then(setPerm)}
                className="flex w-full items-center gap-2 border-b border-border bg-primary/5 px-4 py-2.5 text-left text-[13px] font-semibold text-primary"
              >
                <Bell className="h-4 w-4" /> Enable browser alerts
              </button>
            )}

            <div className="max-h-80 overflow-y-auto">
              {items.length ? (
                items.map((n) => {
                  const Icon = ICON[n.kind];
                  return (
                    <div key={n.id} className="flex items-start gap-3 border-b border-border px-4 py-2.5 last:border-0">
                      <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', TONE[n.kind])} />
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] font-bold">{n.title}</p>
                        <p className="truncate text-xs text-muted-foreground">{n.body}</p>
                      </div>
                      <span className="shrink-0 text-[11px] text-muted-foreground">{ago(n.at)}</span>
                    </div>
                  );
                })
              ) : (
                <p className="px-4 py-8 text-center text-sm text-muted-foreground">You&apos;re all caught up.</p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
