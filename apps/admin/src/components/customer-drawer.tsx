'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Ban, ShieldCheck, X } from 'lucide-react';
import { toast } from 'sonner';
import { formatINR, type CustomerDetail } from '@srkr/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useBlockCustomer, useCustomer } from '@/lib/queries';
import { ApiError } from '@/lib/api';

export function CustomerDrawer({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { data, isLoading } = useCustomer(id);
  const block = useBlockCustomer();

  const toggleBlock = async (c: CustomerDetail) => {
    try {
      await block.mutateAsync({ id: c.id, isBlocked: !c.isBlocked });
      toast.success(c.isBlocked ? 'Customer unblocked' : 'Customer blocked');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'Could not update');
    }
  };

  return (
    <AnimatePresence>
      {id && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="fixed inset-0 z-40 bg-black/40" />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 38 }}
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-border bg-surface shadow-pop"
          >
            <header className="flex items-center justify-between border-b border-border px-5 py-4">
              <h2 className="font-extrabold tracking-tight">Customer</h2>
              <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-lg text-muted-foreground transition hover:bg-muted"><X className="h-5 w-5" /></button>
            </header>
            <div className="flex-1 overflow-y-auto p-5">
              {isLoading || !data ? (
                <div className="space-y-3"><Skeleton className="h-20 w-full" /><Skeleton className="h-32 w-full" /></div>
              ) : (
                <div className="space-y-6">
                  <div className="flex items-center gap-3">
                    <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-primary/12 text-xl font-extrabold text-primary">
                      {(data.name?.[0] ?? data.phone[0]).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-lg font-extrabold">{data.name || 'Student'}</p>
                        {data.isBlocked && <Badge variant="danger">Blocked</Badge>}
                      </div>
                      <p className="text-sm text-muted-foreground">+91 {data.phone}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl border border-border p-3">
                      <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Lifetime spend</p>
                      <p className="mt-1 text-xl font-extrabold text-success tnum">{formatINR(data.spend)}</p>
                    </div>
                    <div className="rounded-xl border border-border p-3">
                      <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Orders</p>
                      <p className="mt-1 text-xl font-extrabold tnum">{data.orders}</p>
                    </div>
                  </div>

                  {data.favourites.length > 0 && (
                    <div>
                      <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Favourites</p>
                      <div className="flex flex-wrap gap-2">
                        {data.favourites.map((f) => (
                          <span key={f.name} className="rounded-full border border-border bg-muted px-3 py-1 text-xs font-semibold">
                            {f.name} <span className="text-muted-foreground">×{f.quantity}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Recent orders</p>
                    {data.history.length ? (
                      <div className="rounded-xl border border-border">
                        {data.history.map((o, i) => (
                          <div key={o.id} className={`flex items-center justify-between px-3.5 py-2.5 text-sm ${i > 0 ? 'border-t border-border' : ''}`}>
                            <span className="font-mono text-xs text-muted-foreground">#{o.tokenNumber}</span>
                            <span className="text-xs text-muted-foreground">{new Date(o.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</span>
                            <span className="font-semibold tnum">{formatINR(o.total)}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">No orders yet.</p>
                    )}
                  </div>

                  <Button variant={data.isBlocked ? 'outline' : 'danger'} className="w-full" loading={block.isPending} onClick={() => toggleBlock(data)}>
                    {data.isBlocked ? <><ShieldCheck className="h-4 w-4" /> Unblock customer</> : <><Ban className="h-4 w-4" /> Block customer</>}
                  </Button>
                </div>
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
