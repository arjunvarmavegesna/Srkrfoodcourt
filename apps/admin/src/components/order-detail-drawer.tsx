'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { formatINR, type Order } from '@srkr/shared';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useManageOrder } from '@/lib/queries';
import { ORDER_STATUS_LABEL, ORDER_STATUS_VARIANT, PAYMENT_VARIANT } from '@/lib/order-ui';

const fmt = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : null;

export function OrderDetailDrawer({ orderId, onClose }: { orderId: string | null; onClose: () => void }) {
  const { data: order, isLoading } = useManageOrder(orderId);

  return (
    <AnimatePresence>
      {orderId && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/40"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 38 }}
            className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-border bg-surface shadow-pop"
          >
            <header className="flex items-center justify-between border-b border-border px-5 py-4">
              <h2 className="font-extrabold tracking-tight">Order details</h2>
              <button
                onClick={onClose}
                className="grid h-9 w-9 place-items-center rounded-lg text-muted-foreground transition hover:bg-muted"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </header>

            <div className="flex-1 overflow-y-auto p-5">
              {isLoading || !order ? (
                <div className="space-y-3">
                  <Skeleton className="h-20 w-full" />
                  <Skeleton className="h-40 w-full" />
                </div>
              ) : (
                <OrderBody order={order} />
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

function OrderBody({ order }: { order: Order }) {
  const steps = [
    { label: 'Placed', at: order.createdAt },
    { label: 'Accepted', at: order.acceptedAt },
    { label: 'Ready', at: order.readyAt },
    { label: 'Collected', at: order.collectedAt },
  ];

  return (
    <div className="space-y-6">
      {/* summary */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-bold">{order.orderNumber}</p>
          <p className="text-xs text-muted-foreground">{fmt(order.createdAt)}</p>
        </div>
        <div className="flex flex-col items-end gap-1.5">
          <Badge variant={ORDER_STATUS_VARIANT[order.status]}>{ORDER_STATUS_LABEL[order.status]}</Badge>
          <Badge variant={PAYMENT_VARIANT[order.paymentStatus]}>{order.paymentStatus}</Badge>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Token">
          <span className="font-mono text-2xl font-extrabold tnum">{order.tokenNumber}</span>
        </Field>
        <Field label="Customer">
          <span className="text-base font-bold">{order.customerName}</span>
        </Field>
      </div>

      {/* items */}
      <div>
        <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Items</p>
        <div className="rounded-xl border border-border">
          {order.items.map((it, i) => (
            <div
              key={it.id}
              className={`flex items-start justify-between gap-3 px-3.5 py-2.5 text-sm ${i > 0 ? 'border-t border-border' : ''}`}
            >
              <span className="min-w-0">
                <span className="font-semibold">{it.name}</span>{' '}
                <span className="text-muted-foreground">×{it.quantity}</span>
                {it.note && <span className="block text-xs italic text-warning">↳ {it.note}</span>}
              </span>
              <span className="shrink-0 font-semibold tnum">{formatINR(it.unitPrice * it.quantity)}</span>
            </div>
          ))}
        </div>
      </div>

      {/* bill */}
      <div className="space-y-1 rounded-xl bg-muted/50 p-3.5 text-sm">
        <Row label="Subtotal" value={formatINR(order.subtotal)} />
        <Row label="GST" value={formatINR(order.gst)} />
        {order.discount > 0 && <Row label="Discount" value={`- ${formatINR(order.discount)}`} />}
        <div className="mt-1 flex items-center justify-between border-t border-border pt-2 text-base font-extrabold">
          <span>Total</span>
          <span className="tnum">{formatINR(order.total)}</span>
        </div>
      </div>

      {/* timeline */}
      <div>
        <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Timeline</p>
        <div className="space-y-3">
          {steps.map((s) => (
            <div key={s.label} className="flex items-center gap-3">
              <span className={`h-2.5 w-2.5 rounded-full ${s.at ? 'bg-primary' : 'bg-border'}`} />
              <span className={`text-sm font-semibold ${s.at ? '' : 'text-muted-foreground'}`}>{s.label}</span>
              <span className="ml-auto text-xs text-muted-foreground">{fmt(s.at) ?? '—'}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border p-3">
      <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">{label}</p>
      <div className="mt-1">{children}</div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-muted-foreground">
      <span>{label}</span>
      <span className="tnum">{value}</span>
    </div>
  );
}
