'use client';

import { useState } from 'react';
import { Pencil, Plus, Tag, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { formatINR, type Coupon } from '@srkr/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { CouponForm } from '@/components/coupon-form';
import { useCoupons, useDeleteCoupon, useSaveCoupon } from '@/lib/queries';
import { useRequireRole } from '@/hooks/use-require-role';
import { ApiError } from '@/lib/api';
import { cn } from '@/lib/utils';

const expired = (iso?: string | null) => !!iso && new Date(iso).getTime() < Date.now();

export default function CouponsPage() {
  const { ready } = useRequireRole(['SUPER_ADMIN', 'ADMIN']);
  const { data, isLoading } = useCoupons();
  const save = useSaveCoupon();
  const del = useDeleteCoupon();
  const [editing, setEditing] = useState<Coupon | null>(null);
  const [creating, setCreating] = useState(false);

  if (!ready) return null;

  const remove = async (c: Coupon) => {
    if (!confirm(`Delete coupon ${c.code}?`)) return;
    try {
      await del.mutateAsync(c.id);
      toast.success('Coupon deleted');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'Could not delete');
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Tag className="h-6 w-6 text-primary" />
          <h1 className="text-2xl font-extrabold tracking-tight">Coupons</h1>
        </div>
        <Button onClick={() => setCreating(true)}><Plus className="h-4 w-4" /> New coupon</Button>
      </div>

      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 w-full rounded-xl" />)}</div>
      ) : data && data.length ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {data.map((c) => {
            const off = c.type === 'PERCENT' ? `${c.value}% off` : `${formatINR(c.value)} off`;
            const dead = !c.isActive || expired(c.expiresAt);
            return (
              <div key={c.id} className={cn('rounded-xl border border-border bg-surface p-4 shadow-soft', dead && 'opacity-70')}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-lg font-extrabold tracking-wide">{c.code}</span>
                      {!c.isActive ? <Badge variant="neutral">Off</Badge> : expired(c.expiresAt) ? <Badge variant="danger">Expired</Badge> : <Badge variant="success">Live</Badge>}
                    </div>
                    <p className="mt-0.5 text-sm font-bold text-primary">{off}</p>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => setEditing(c)} className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground transition hover:bg-muted hover:text-foreground"><Pencil className="h-4 w-4" /></button>
                    <button onClick={() => remove(c)} className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground transition hover:bg-danger/10 hover:text-danger"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                  {c.minOrder > 0 && <span>Min {formatINR(c.minOrder)}</span>}
                  {c.type === 'PERCENT' && c.maxDiscount && <span>Cap {formatINR(c.maxDiscount)}</span>}
                  <span>Used {c.usedCount}{c.usageLimit ? ` / ${c.usageLimit}` : ''}</span>
                  {c.expiresAt && <span>Ends {new Date(c.expiresAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</span>}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border py-16 text-center">
          <span className="text-4xl">🎟️</span>
          <p className="font-bold">No coupons yet</p>
          <Button onClick={() => setCreating(true)} className="mt-1"><Plus className="h-4 w-4" /> Create a coupon</Button>
        </div>
      )}

      {(creating || editing) && <CouponForm open coupon={editing} onClose={() => { setCreating(false); setEditing(null); }} />}
    </div>
  );
}
