'use client';

import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Search, Users } from 'lucide-react';
import { formatINR } from '@srkr/shared';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { CustomerDrawer } from '@/components/customer-drawer';
import { useCustomers } from '@/lib/queries';
import { useRequireRole } from '@/hooks/use-require-role';
import { useDebounce } from '@/hooks/use-debounce';

export default function CustomersPage() {
  const { ready } = useRequireRole(['SUPER_ADMIN', 'ADMIN']);
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<string | null>(null);
  const debouncedQ = useDebounce(q, 300);
  useEffect(() => setPage(1), [debouncedQ]);

  const { data, isLoading } = useCustomers({ q: debouncedQ || undefined, page });
  const rows = data?.data ?? [];
  const meta = data?.meta;

  if (!ready) return null;

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Users className="h-6 w-6 text-primary" />
          <h1 className="text-2xl font-extrabold tracking-tight">Customers</h1>
          {meta && <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-bold text-muted-foreground tnum">{meta.total}</span>}
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or phone" className="pl-9" />
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-soft">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-[11px] font-bold uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Orders</th>
                <th className="px-4 py-3">Lifetime spend</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i} className="border-b border-border last:border-0"><td className="px-4 py-3" colSpan={5}><Skeleton className="h-6 w-full" /></td></tr>
                ))
              ) : rows.length ? (
                rows.map((c) => (
                  <tr key={c.id} onClick={() => setOpenId(c.id)} className="cursor-pointer border-b border-border transition-colors last:border-0 hover:bg-muted/50">
                    <td className="px-4 py-3 font-semibold">{c.name || 'Student'}</td>
                    <td className="px-4 py-3 text-muted-foreground">+91 {c.phone}</td>
                    <td className="px-4 py-3 tnum">{c.orders}</td>
                    <td className="px-4 py-3 font-semibold tnum">{formatINR(c.spend)}</td>
                    <td className="px-4 py-3">{c.isBlocked ? <Badge variant="danger">Blocked</Badge> : <Badge variant="success">Active</Badge>}</td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan={5}><div className="flex flex-col items-center gap-2 py-16 text-center"><span className="text-4xl">🧑‍🎓</span><p className="font-bold">No customers yet</p><p className="text-sm text-muted-foreground">Students appear here after they place their first order.</p></div></td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {meta && meta.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between">
          <p className="text-sm text-muted-foreground">Page {meta.page} of {meta.totalPages}</p>
          <div className="flex gap-2">
            <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={meta.page <= 1} className="grid h-9 w-9 place-items-center rounded-lg border border-border transition hover:bg-muted disabled:opacity-40"><ChevronLeft className="h-4 w-4" /></button>
            <button onClick={() => setPage((p) => p + 1)} disabled={!meta.hasNext} className="grid h-9 w-9 place-items-center rounded-lg border border-border transition hover:bg-muted disabled:opacity-40"><ChevronRight className="h-4 w-4" /></button>
          </div>
        </div>
      )}

      <CustomerDrawer id={openId} onClose={() => setOpenId(null)} />
    </div>
  );
}
