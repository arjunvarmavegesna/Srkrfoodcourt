'use client';

import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { formatINR, ORDER_STATUS_LABEL, type OrderStatus } from '@srkr/shared';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { BottomNav } from '@/components/bottom-nav';
import { useMyOrders } from '@/lib/queries';
import { useRequireAuth } from '@/hooks/use-require-auth';
import { useAuthStore } from '@/store/auth';
import { cn } from '@/lib/utils';

const STATUS_STYLE: Record<OrderStatus, string> = {
  RECEIVED: 'bg-secondary text-secondary-foreground',
  ACCEPTED: 'bg-primary/10 text-primary',
  PREPARING: 'bg-primary/10 text-primary',
  READY: 'bg-success/12 text-success',
  COLLECTED: 'bg-secondary text-muted-foreground',
  CANCELLED: 'bg-danger/12 text-danger',
};

export default function OrdersPage() {
  const { ready, authed } = useRequireAuth();
  const user = useAuthStore((s) => s.user);
  const { data: orders, isLoading } = useMyOrders();

  if (!ready || !authed) return null;

  const active = orders?.filter((o) => !['COLLECTED', 'CANCELLED'].includes(o.status)) ?? [];

  return (
    <div className="min-h-dvh pb-24">
      <header className="sticky top-0 z-30 glass">
        <div className="container flex h-14 items-center">
          <div>
            <h1 className="font-display text-lg font-extrabold tracking-tight">My orders</h1>
            <p className="text-xs text-muted-foreground">+91 {user?.phone}</p>
          </div>
        </div>
      </header>

      <main className="container space-y-3 py-4">
        {isLoading ? (
          Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 w-full rounded-2xl" />)
        ) : orders && orders.length > 0 ? (
          <>
            {active.length > 0 && (
              <p className="px-1 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                Active
              </p>
            )}
            {orders.map((o) => {
              const live = !['COLLECTED', 'CANCELLED'].includes(o.status);
              return (
                <Link
                  key={o.id}
                  href={`/order/${o.id}`}
                  className="flex items-center gap-3.5 rounded-2xl border border-border bg-card p-3.5 shadow-soft transition active:scale-[0.99] hover:shadow-card"
                >
                  <div
                    className={cn(
                      'grid h-14 w-14 shrink-0 place-items-center rounded-2xl font-display text-xl font-extrabold tnum',
                      live ? 'bg-primary text-primary-foreground shadow-btn' : 'bg-secondary text-foreground',
                    )}
                  >
                    {o.tokenNumber}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold">{o.orderNumber}</p>
                    <p className="text-xs text-muted-foreground">
                      {o.items.length} item{o.items.length > 1 ? 's' : ''} · {formatINR(o.total)}
                    </p>
                    <span
                      className={cn(
                        'mt-1.5 inline-block rounded-full px-2 py-0.5 text-[11px] font-bold',
                        STATUS_STYLE[o.status],
                      )}
                    >
                      {ORDER_STATUS_LABEL[o.status]}
                    </span>
                  </div>
                  <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" />
                </Link>
              );
            })}
          </>
        ) : (
          <div className="flex flex-col items-center gap-3 py-24 text-center">
            <span className="text-5xl">🧾</span>
            <p className="font-bold">No orders yet</p>
            <p className="text-sm text-muted-foreground">Your orders will show up here.</p>
            <Link href="/">
              <Button className="mt-1">Start ordering</Button>
            </Link>
          </div>
        )}
      </main>

      <BottomNav />
    </div>
  );
}
