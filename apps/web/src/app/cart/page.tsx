'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Minus, Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { formatINR, GST_RATE } from '@srkr/shared';
import { FoodImage } from '@/components/food-image';
import { VegMark } from '@/components/ui/veg-badge';
import { Button } from '@/components/ui/button';
import { useCartStore } from '@/store/cart';

export default function CartPage() {
  const router = useRouter();
  const lines = useCartStore((s) => s.lines);
  const setQuantity = useCartStore((s) => s.setQuantity);
  const remove = useCartStore((s) => s.remove);

  const subtotal = lines.reduce((sum, l) => sum + l.product.price * l.quantity, 0);
  const gst = Math.round(subtotal * GST_RATE);
  const total = subtotal + gst;

  if (lines.length === 0) {
    return (
      <div className="grid min-h-dvh place-items-center px-4">
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="text-6xl">🛒</span>
          <h1 className="font-display text-xl font-extrabold">Your cart is empty</h1>
          <p className="text-sm text-muted-foreground">Add something delicious to get started.</p>
          <Link href="/">
            <Button className="mt-1">Browse menu</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh pb-40">
      <header className="sticky top-0 z-40 glass border-b border-border/60">
        <div className="container flex h-16 items-center gap-3">
          <button onClick={() => router.back()} className="grid h-10 w-10 place-items-center rounded-full border border-border bg-card" aria-label="Back">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="font-display text-lg font-extrabold">Your Cart</h1>
            <p className="text-xs text-muted-foreground">{lines.length} item{lines.length > 1 ? 's' : ''}</p>
          </div>
        </div>
      </header>

      <main className="container space-y-3 py-4">
        <AnimatePresence initial={false}>
          {lines.map((line) => (
            <motion.div
              key={line.product.id}
              layout
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="flex gap-3 rounded-2xl border border-border bg-card p-3 shadow-card"
            >
              <FoodImage
                src={line.product.imageUrl}
                alt={line.product.name}
                emoji={line.product.category?.emoji}
                className="h-20 w-20 shrink-0 rounded-xl"
              />
              <div className="flex flex-1 flex-col">
                <div className="flex items-start gap-1.5">
                  <VegMark type={line.product.foodType} className="mt-0.5" />
                  <h3 className="text-sm font-semibold leading-tight">{line.product.name}</h3>
                </div>
                {line.note && <p className="mt-0.5 text-xs text-muted-foreground">📝 {line.note}</p>}
                <div className="mt-auto flex items-center justify-between pt-2">
                  <span className="font-bold">{formatINR(line.product.price * line.quantity)}</span>
                  <div className="inline-flex h-9 items-center gap-1 rounded-xl bg-secondary px-1.5 font-bold">
                    <button onClick={() => setQuantity(line.product.id, line.quantity - 1)} className="grid h-6 w-6 place-items-center rounded-lg hover:bg-background" aria-label="Decrease">
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-5 text-center text-sm tabular-nums">{line.quantity}</span>
                    <button onClick={() => setQuantity(line.product.id, line.quantity + 1)} className="grid h-6 w-6 place-items-center rounded-lg hover:bg-background" aria-label="Increase">
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
              <button onClick={() => remove(line.product.id)} className="self-start text-muted-foreground hover:text-nonveg" aria-label="Remove">
                <Trash2 className="h-4 w-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>

        {/* Bill summary */}
        <div className="rounded-2xl border border-border bg-card p-4 shadow-card">
          <h2 className="mb-3 text-sm font-bold">Bill Details</h2>
          <Row label="Item total" value={formatINR(subtotal)} />
          <Row label={`GST (${Math.round(GST_RATE * 100)}%)`} value={formatINR(gst)} />
          <div className="my-2 border-t border-dashed border-border" />
          <Row label="To pay" value={formatINR(total)} bold />
          <p className="mt-2 text-xs text-muted-foreground">Have a coupon? Apply it at checkout.</p>
        </div>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-50 glass border-t border-border px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
        <div className="container flex items-center gap-3">
          <div className="leading-tight">
            <p className="text-xs text-muted-foreground">Total</p>
            <p className="font-display text-lg font-extrabold">{formatINR(total)}</p>
          </div>
          <Link href="/checkout" className="flex-1">
            <Button className="h-12 w-full" size="lg">
              Checkout <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className={`flex items-center justify-between py-1 text-sm ${bold ? 'font-bold' : 'text-muted-foreground'}`}>
      <span>{label}</span>
      <span className={bold ? 'text-foreground' : ''}>{value}</span>
    </div>
  );
}
