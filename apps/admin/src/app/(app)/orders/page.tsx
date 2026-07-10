'use client';

import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, ListOrdered, Search } from 'lucide-react';
import { formatINR, ORDER_STATUSES, PAYMENT_STATUSES, type OrderSort } from '@srkr/shared';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { OrderDetailDrawer } from '@/components/order-detail-drawer';
import { useManageOrders } from '@/lib/queries';
import { useRequireRole } from '@/hooks/use-require-role';
import { useDebounce } from '@/hooks/use-debounce';
import { ORDER_STATUS_LABEL, ORDER_STATUS_VARIANT, PAYMENT_VARIANT } from '@/lib/order-ui';
import { cn } from '@/lib/utils';

const SORTS: { value: OrderSort; label: string }[] = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'amount_high', label: 'Amount: high → low' },
  { value: 'amount_low', label: 'Amount: low → high' },
];

export default function OrdersPage() {
  const { ready } = useRequireRole(['SUPER_ADMIN', 'ADMIN']);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [payment, setPayment] = useState('all');
  const [sort, setSort] = useState<OrderSort>('newest');
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<string | null>(null);
  const debouncedQ = useDebounce(q, 300);

  useEffect(() => setPage(1), [debouncedQ, status, payment, sort]);

  const { data, isFetching } = useManageOrders({
    q: debouncedQ || undefined,
    status,
    payment,
    sort,
    page,
    limit: 20,
  });

  if (!ready) return null;

  const rows = data?.data ?? [];
  const meta = data?.meta;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-5 flex items-center gap-2">
        <ListOrdered className="h-6 w-6 text-primary" />
        <h1 className="text-2xl font-extrabold tracking-tight">Orders</h1>
        {meta && (
          <span className="ml-1 rounded-full bg-muted px-2 py-0.5 text-xs font-bold text-muted-foreground tnum">
            {meta.total}
          </span>
        )}
      </div>

      {/* toolbar */}
      <div className="mb-4 flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search order #, name, token" className="pl-9" />
        </div>
        <Select value={status} onChange={setStatus}>
          <option value="all">All statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>{ORDER_STATUS_LABEL[s]}</option>
          ))}
        </Select>
        <Select value={payment} onChange={setPayment}>
          <option value="all">All payments</option>
          {PAYMENT_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </Select>
        <Select value={sort} onChange={(v) => setSort(v as OrderSort)}>
          {SORTS.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </Select>
      </div>

      {/* table */}
      <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-soft">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Token</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Items</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Time</th>
              </tr>
            </thead>
            <tbody className={cn(isFetching && 'opacity-60 transition-opacity')}>
              {!data ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i} className="border-b border-border last:border-0">
                    <td className="px-4 py-3" colSpan={8}><Skeleton className="h-6 w-full" /></td>
                  </tr>
                ))
              ) : rows.length > 0 ? (
                rows.map((o) => (
                  <tr
                    key={o.id}
                    onClick={() => setOpenId(o.id)}
                    className="cursor-pointer border-b border-border transition-colors last:border-0 hover:bg-muted/50"
                  >
                    <td className="px-4 py-3 font-semibold">{o.orderNumber}</td>
                    <td className="px-4 py-3"><span className="font-mono font-bold tnum">{o.tokenNumber}</span></td>
                    <td className="px-4 py-3">{o.customerName}</td>
                    <td className="px-4 py-3 text-muted-foreground tnum">
                      {o.items.reduce((n, i) => n + i.quantity, 0)}
                    </td>
                    <td className="px-4 py-3 font-semibold tnum">{formatINR(o.total)}</td>
                    <td className="px-4 py-3"><Badge variant={PAYMENT_VARIANT[o.paymentStatus]}>{o.paymentStatus}</Badge></td>
                    <td className="px-4 py-3"><Badge variant={ORDER_STATUS_VARIANT[o.status]}>{ORDER_STATUS_LABEL[o.status]}</Badge></td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {new Date(o.createdAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8}>
                    <div className="flex flex-col items-center gap-2 py-16 text-center">
                      <span className="text-4xl">🔍</span>
                      <p className="font-bold">No orders found</p>
                      <p className="text-sm text-muted-foreground">Try clearing the filters or search.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* pagination */}
      {meta && meta.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Page {meta.page} of {meta.totalPages} · {meta.total} orders
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={meta.page <= 1}
              className="grid h-9 w-9 place-items-center rounded-lg border border-border transition hover:bg-muted disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={() => setPage((p) => p + 1)}
              disabled={!meta.hasNext}
              className="grid h-9 w-9 place-items-center rounded-lg border border-border transition hover:bg-muted disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <OrderDetailDrawer orderId={openId} onClose={() => setOpenId(null)} />
    </div>
  );
}

function Select({
  value,
  onChange,
  children,
}: {
  value: string;
  onChange: (v: string) => void;
  children: React.ReactNode;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-10 rounded-lg border border-input bg-surface px-3 text-sm font-medium text-foreground shadow-xs outline-none transition-shadow focus-visible:border-primary focus-visible:shadow-focus"
    >
      {children}
    </select>
  );
}
