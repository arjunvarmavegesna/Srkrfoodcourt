'use client';

import { useMemo, useState } from 'react';
import { PackageCheck, Search } from 'lucide-react';
import { formatINR } from '@srkr/shared';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useReadyOrders } from '@/lib/queries';
import { useRequireRole } from '@/hooks/use-require-role';
import { waitLabel, sinceMins } from '@/lib/utils';

export default function ReadyOrdersPage() {
  const { ready } = useRequireRole(['CASHIER', 'ADMIN', 'SUPER_ADMIN']);
  const { data, isLoading } = useReadyOrders({ refetchInterval: 10_000 });
  const [q, setQ] = useState('');

  const rows = useMemo(() => {
    const list = data ?? [];
    const needle = q.trim().toLowerCase();
    const filtered = needle
      ? list.filter(
          (o) =>
            String(o.tokenNumber).includes(needle) ||
            o.customerName.toLowerCase().includes(needle) ||
            o.orderNumber.toLowerCase().includes(needle),
        )
      : list;
    return [...filtered].sort((a, b) => sinceMins(b.readyAt) - sinceMins(a.readyAt));
  }, [data, q]);

  if (!ready) return null;

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight">
            <PackageCheck className="h-6 w-6 text-primary" /> Ready for pickup
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Orders waiting at the counter · auto-refreshes
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search token, name, order #"
            className="pl-9"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-soft">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-3">Token</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Items</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Waiting</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="border-b border-border last:border-0">
                    <td className="px-4 py-3" colSpan={6}>
                      <Skeleton className="h-6 w-full" />
                    </td>
                  </tr>
                ))
              ) : rows.length > 0 ? (
                rows.map((o) => {
                  const mins = sinceMins(o.readyAt);
                  return (
                    <tr key={o.id} className="border-b border-border transition-colors last:border-0 hover:bg-muted/40">
                      <td className="px-4 py-3">
                        <span className="font-mono text-base font-extrabold tnum">{o.tokenNumber}</span>
                      </td>
                      <td className="px-4 py-3 font-semibold">{o.customerName}</td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {o.items.reduce((n, i) => n + i.quantity, 0)} item
                        {o.items.reduce((n, i) => n + i.quantity, 0) > 1 ? 's' : ''}
                      </td>
                      <td className="px-4 py-3 font-semibold tnum">{formatINR(o.total)}</td>
                      <td className="px-4 py-3">
                        <span className={mins >= 10 ? 'font-bold text-danger' : 'text-foreground'}>
                          {waitLabel(o.readyAt)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="warning">Awaiting pickup</Badge>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6}>
                    <div className="flex flex-col items-center gap-2 py-16 text-center">
                      <span className="text-4xl">✅</span>
                      <p className="font-bold">No orders waiting</p>
                      <p className="text-sm text-muted-foreground">
                        Ready orders will appear here the moment the kitchen marks them done.
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
