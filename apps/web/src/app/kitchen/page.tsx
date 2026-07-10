'use client';

import { AnimatePresence } from 'framer-motion';
import {
  Lock,
  LogOut,
  Maximize,
  Minimize,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { WS_EVENTS, type Order, type OrderStatus } from '@srkr/shared';
import { KitchenOrderCard } from '@/components/kitchen/kitchen-order-card';
import { LogoMark } from '@/components/logo';
import { useAdvanceStatus, useKitchenQueue } from '@/lib/queries';
import { ensureAudio, playNewOrderChime } from '@/lib/kitchen-sound';
import { getSocket } from '@/lib/socket';
import { useRequireRole } from '@/hooks/use-require-role';
import { useAuthStore } from '@/store/auth';

const COLUMNS: { key: string; title: string; statuses: OrderStatus[]; tint: string }[] = [
  { key: 'new', title: 'New Orders', statuses: ['RECEIVED'], tint: 'text-sky-400' },
  { key: 'cooking', title: 'Preparing', statuses: ['ACCEPTED', 'PREPARING'], tint: 'text-amber-400' },
  { key: 'ready', title: 'Ready for Pickup', statuses: ['READY'], tint: 'text-emerald-400' },
];

export default function KitchenPage() {
  const router = useRouter();
  const qc = useQueryClient();
  const { ready, authed, authorized } = useRequireRole([
    'KITCHEN_STAFF',
    'CASHIER',
    'ADMIN',
    'SUPER_ADMIN',
  ]);
  const clearAuth = useAuthStore((s) => s.clear);

  const { data: orders, isLoading, isError } = useKitchenQueue();
  const advance = useAdvanceStatus();
  const [pendingId, setPendingId] = useState<string | null>(null);

  const [soundOn, setSoundOn] = useState(false);
  const [connected, setConnected] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [clock, setClock] = useState('');

  // live clock
  useEffect(() => {
    const tick = () =>
      setClock(new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);

  // socket: join kitchen, react to live events
  useEffect(() => {
    if (!authorized) return;
    const socket = getSocket();
    const join = () => {
      setConnected(true);
      socket.emit(WS_EVENTS.JOIN_KITCHEN);
    };
    if (socket.connected) join();
    socket.on('connect', join);
    socket.on('disconnect', () => setConnected(false));

    const onCreated = () => {
      if (soundOn) playNewOrderChime();
      qc.invalidateQueries({ queryKey: ['kitchen'] });
    };
    const onUpdated = () => qc.invalidateQueries({ queryKey: ['kitchen'] });
    socket.on(WS_EVENTS.ORDER_CREATED, onCreated);
    socket.on(WS_EVENTS.ORDER_UPDATED, onUpdated);

    return () => {
      socket.off('connect', join);
      socket.off(WS_EVENTS.ORDER_CREATED, onCreated);
      socket.off(WS_EVENTS.ORDER_UPDATED, onUpdated);
    };
  }, [authorized, soundOn, qc]);

  // fullscreen state sync
  useEffect(() => {
    const onChange = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen().catch(() => undefined);
  }, []);

  const toggleSound = useCallback(() => {
    setSoundOn((on) => {
      const next = !on;
      if (next) {
        ensureAudio();
        playNewOrderChime();
      }
      return next;
    });
  }, []);

  const onAdvance = async (orderId: string, status: OrderStatus) => {
    setPendingId(orderId);
    try {
      await advance.mutateAsync({ orderId, status });
    } catch {
      toast.error('Could not update order');
    } finally {
      setPendingId(null);
    }
  };

  const grouped = useMemo(() => {
    const map: Record<string, Order[]> = { new: [], cooking: [], ready: [] };
    for (const o of orders ?? []) {
      const col = COLUMNS.find((c) => c.statuses.includes(o.status));
      if (col) map[col.key]!.push(o);
    }
    return map;
  }, [orders]);

  if (!ready) return <FullScreenMessage>Loading…</FullScreenMessage>;
  if (!authed) return null; // guard redirects to /login

  if (!authorized) {
    return (
      <FullScreenMessage>
        <Lock className="mb-3 h-10 w-10 text-zinc-500" />
        <p className="text-lg font-bold">Staff access only</p>
        <p className="mb-4 text-sm text-zinc-400">This screen is for kitchen staff.</p>
        <Link href="/" className="rounded-xl bg-zinc-800 px-4 py-2 text-sm font-semibold hover:bg-zinc-700">
          Back to app
        </Link>
      </FullScreenMessage>
    );
  }

  const total = orders?.length ?? 0;

  return (
    <div className="min-h-dvh bg-zinc-950 text-zinc-100">
      {/* top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-zinc-800 bg-zinc-950/90 px-4 py-3 backdrop-blur">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary text-primary-foreground">
            <LogoMark className="h-3/5 w-3/5" />
          </span>
          <div className="leading-tight">
            <h1 className="font-display text-lg font-extrabold">Kitchen Display</h1>
            <p className="flex items-center gap-1.5 text-xs text-zinc-400">
              {connected ? (
                <><Wifi className="h-3 w-3 text-emerald-400" /> Live</>
              ) : (
                <><WifiOff className="h-3 w-3 text-red-400" /> Reconnecting…</>
              )}
              <span className="text-zinc-600">•</span> {total} active
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden font-mono text-sm tabular-nums text-zinc-400 sm:block">{clock}</span>
          <IconBtn onClick={toggleSound} active={soundOn} title="Sound">
            {soundOn ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
          </IconBtn>
          <IconBtn onClick={toggleFullscreen} title="Fullscreen">
            {fullscreen ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}
          </IconBtn>
          <IconBtn
            onClick={() => {
              clearAuth();
              router.replace('/login?next=/kitchen');
            }}
            title="Logout"
          >
            <LogOut className="h-5 w-5" />
          </IconBtn>
        </div>
      </header>

      {/* board */}
      <main className="grid gap-4 p-4 md:grid-cols-2 xl:grid-cols-3">
        {COLUMNS.map((col) => (
          <section key={col.key} className="flex flex-col">
            <div className="mb-3 flex items-center justify-between">
              <h2 className={`font-display text-base font-extrabold ${col.tint}`}>{col.title}</h2>
              <span className="grid h-7 min-w-7 place-items-center rounded-full bg-zinc-800 px-2 text-sm font-bold">
                {grouped[col.key]?.length ?? 0}
              </span>
            </div>

            <div className="flex flex-col gap-3">
              {isLoading ? (
                <SkeletonCard />
              ) : isError ? (
                <p className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-300">
                  Failed to load queue.
                </p>
              ) : (grouped[col.key]?.length ?? 0) === 0 ? (
                <div className="rounded-2xl border border-dashed border-zinc-800 py-10 text-center text-sm text-zinc-600">
                  No orders
                </div>
              ) : (
                <AnimatePresence mode="popLayout">
                  {grouped[col.key]!.map((order) => (
                    <KitchenOrderCard
                      key={order.id}
                      order={order}
                      onAdvance={onAdvance}
                      pending={pendingId === order.id}
                    />
                  ))}
                </AnimatePresence>
              )}
            </div>
          </section>
        ))}
      </main>
    </div>
  );
}

function IconBtn({
  children,
  onClick,
  title,
  active,
}: {
  children: React.ReactNode;
  onClick: () => void;
  title: string;
  active?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={`grid h-10 w-10 place-items-center rounded-xl border transition active:scale-95 ${
        active
          ? 'border-primary/60 bg-primary/20 text-primary'
          : 'border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
      }`}
    >
      {children}
    </button>
  );
}

function SkeletonCard() {
  return <div className="h-44 animate-pulse rounded-2xl bg-zinc-900" />;
}

function FullScreenMessage({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-zinc-950 text-zinc-100">
      <div className="flex flex-col items-center px-4 text-center">{children}</div>
    </div>
  );
}
