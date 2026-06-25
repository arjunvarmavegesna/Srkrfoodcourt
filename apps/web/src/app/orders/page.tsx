'use client';

import { ArrowLeft, ChevronRight, LogOut } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { formatINR, ORDER_STATUS_LABEL } from '@srkr/shared';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useMyOrders } from '@/lib/queries';
import { useRequireAuth } from '@/hooks/use-require-auth';
import { useAuthStore } from '@/store/auth';

export default function OrdersPage() {
  const router = useRouter();
  const { ready, authed } = useRequireAuth();
  const user = useAuthStore((s) => s.user);
  const clear = useAuthStore((s) => s.clear);
  const { data: orders, isLoading } = useMyOrders();

  if (!ready || !authed) return null;

  return (
    <div className="min-h-dvh pb-10">
      <header className="sticky top-0 z-40 glass border-b border-border/60">
        <div className="container flex h-16 items-center gap-3">
          <button onClick={() => router.push('/')} className="grid h-10 w-10 place-items-center rounded-full border border-border bg-card" aria-label="Back">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="flex-1">
            <h1 className="font-display text-lg font-extrabold">My Orders</h1>
            <p className="text-xs text-muted-foreground">+91 {user?.phone}</p>
          </div>
          <button
            onClick={() => { clear(); router.replace('/'); }}
            className="inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-nonveg"
          >
            <LogOut className="h-4 w-4" /> Logout
          </button>
        </div>
      </header>

      <main className="container space-y-3 py-4">
        {isLoading ? (
          Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 w-full rounded-2xl" />)
        ) : orders && orders.length > 0 ? (
          orders.map((o) => (
            <Link
              key={o.id}
              href={`/order/${o.id}`}
              className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-card transition hover:bg-muted/40"
            >
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl brand-gradient font-display text-lg font-extrabold text-white">
                {o.tokenNumber}
              </div>
              <div className="flex-1">
                <p className="text-sm font-bold">{o.orderNumber}</p>
                <p className="text-xs text-muted-foreground">
                  {o.items.length} item{o.items.length > 1 ? 's' : ''} · {formatINR(o.total)}
                </p>
                <span className="mt-1 inline-block rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold">
                  {ORDER_STATUS_LABEL[o.status]}
                </span>
              </div>
              <ChevronRight className="h-5 w-5 text-muted-foreground" />
            </Link>
          ))
        ) : (
          <div className="flex flex-col items-center gap-3 py-20 text-center">
            <span className="text-5xl">🧾</span>
            <p className="font-semibold">No orders yet</p>
            <Link href="/"><Button>Start ordering</Button></Link>
          </div>
        )}
      </main>
    </div>
  );
}
