'use client';

import { AnimatePresence } from 'framer-motion';
import { Maximize, Minimize, Volume2, VolumeX, Wifi, WifiOff } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { WS_EVENTS, type Order, type OrderStatus } from '@srkr/shared';
import { KitchenCard } from '@/components/kitchen-card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAdvanceStatus, useKitchenQueue } from '@/lib/queries';
import { ensureAudio, playNewOrderChime } from '@/lib/kitchen-sound';
import { getSocket } from '@/lib/socket';
import { useRequireRole } from '@/hooks/use-require-role';
import { cn } from '@/lib/utils';

const COLUMNS: { key: string; title: string; statuses: OrderStatus[]; tint: string }[] = [
  { key: 'new', title: 'New orders', statuses: ['RECEIVED'], tint: 'text-primary' },
  { key: 'cooking', title: 'Preparing', statuses: ['ACCEPTED', 'PREPARING'], tint: 'text-warning' },
  { key: 'ready', title: 'Ready for pickup', statuses: ['READY'], tint: 'text-success' },
];

export default function KitchenPage() {
  const { ready: authorized } = useRequireRole(['KITCHEN_STAFF', 'ADMIN', 'SUPER_ADMIN']);
  const qc = useQueryClient();
  const { data: orders, isLoading, isError } = useKitchenQueue({ refetchInterval: 8_000 });
  const advance = useAdvanceStatus();
  const [pendingId, setPendingId] = useState<string | null>(null);

  const [soundOn, setSoundOn] = useState(false);
  const [connected, setConnected] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [clock, setClock] = useState('');
  const boardRef = useRef<HTMLDivElement>(null);
  const knownIds = useRef<Set<string>>(new Set());

  // live clock
  useEffect(() => {
    const tick = () =>
      setClock(new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);

  // socket: join kitchen feed, react live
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

  // chime when a new order id appears via polling too (belt & suspenders)
  useEffect(() => {
    if (!orders) return;
    const incoming = orders.filter((o) => o.status === 'RECEIVED');
    if (knownIds.current.size > 0) {
      const fresh = incoming.some((o) => !knownIds.current.has(o.id));
      if (fresh && soundOn) playNewOrderChime();
    }
    knownIds.current = new Set(incoming.map((o) => o.id));
  }, [orders, soundOn]);

  // fullscreen sync
  useEffect(() => {
    const onChange = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void boardRef.current?.requestFullscreen().catch(() => undefined);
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

  if (!authorized) return null;

  const total = orders?.length ?? 0;

  return (
    <div ref={boardRef} className="flex min-h-full flex-col bg-background">
      {/* toolbar */}
      <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-border bg-surface px-4 py-3">
        <div>
          <h1 className="text-lg font-extrabold tracking-tight">Kitchen Display</h1>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            {connected ? (
              <><Wifi className="h-3 w-3 text-success" /> Live</>
            ) : (
              <><WifiOff className="h-3 w-3 text-danger" /> Reconnecting…</>
            )}
            <span className="text-border">•</span> {total} active
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden font-mono text-sm tnum text-muted-foreground sm:block">{clock}</span>
          <ToolBtn onClick={toggleSound} active={soundOn} title={soundOn ? 'Mute' : 'Sound alerts'}>
            {soundOn ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
          </ToolBtn>
          <ToolBtn onClick={toggleFullscreen} title="Fullscreen">
            {fullscreen ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}
          </ToolBtn>
        </div>
      </header>

      {/* board */}
      <main className="grid flex-1 gap-4 p-4 md:grid-cols-2 xl:grid-cols-3">
        {COLUMNS.map((col) => (
          <section key={col.key} className="flex flex-col">
            <div className="mb-3 flex items-center justify-between">
              <h2 className={cn('text-base font-extrabold', col.tint)}>{col.title}</h2>
              <span className="grid h-7 min-w-7 place-items-center rounded-full bg-muted px-2 text-sm font-bold tnum">
                {grouped[col.key]?.length ?? 0}
              </span>
            </div>

            <div className="flex flex-col gap-3">
              {isLoading ? (
                <Skeleton className="h-44 w-full rounded-2xl" />
              ) : isError ? (
                <p className="rounded-xl border border-danger/30 bg-danger/10 p-4 text-sm text-danger">
                  Failed to load queue.
                </p>
              ) : (grouped[col.key]?.length ?? 0) === 0 ? (
                <div className="rounded-2xl border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
                  No orders
                </div>
              ) : (
                <AnimatePresence mode="popLayout">
                  {grouped[col.key]!.map((order) => (
                    <KitchenCard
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

function ToolBtn({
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
      className={cn(
        'grid h-10 w-10 place-items-center rounded-lg border transition active:scale-95',
        active
          ? 'border-primary/60 bg-primary/15 text-primary'
          : 'border-border bg-surface text-muted-foreground hover:bg-muted',
      )}
    >
      {children}
    </button>
  );
}
