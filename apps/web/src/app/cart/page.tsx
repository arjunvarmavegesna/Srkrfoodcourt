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
      <div className="grid min-h-dvh place-items-center px-5">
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
      <header className="sticky top-0 z-40 border-b border-border/60 glass">
        <div className="container flex h-14 items-center gap-3">
          <button
            onClick={() => router.back()}
            className="grid h-10 w-10 place-items-center rounded-full border border-border bg-card shadow-xs transition active:scale-90"
            aria-label="Back"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="font-display text-lg font-extrabold tracking-tight">Your cart</h1>
            <p className="text-xs text-muted-foreground">
              {lines.length} item{lines.length > 1 ? 's' : ''}
            </p>
          </div>
        </div>
      </header>

      <main className="container space-y-3 py-4">
        <AnimatePresence initial={false}>
          {lines.map((line) => (
            <motion.div
              key={line.product.id}
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, height: 0, marginBottom: 0 }}
              className="flex gap-3 rounded-2xl border border-border bg-card p-3 shadow-soft"
            >
              <FoodImage
                src={line.product.imageUrl}
                alt={line.product.name}
                emoji={line.product.category?.emoji}
                className="h-20 w-20 shrink-0 rounded-xl"
              />
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start gap-1.5">
                  <VegMark type={line.product.foodType} className="mt-0.5" />
                  <h3 className="line-clamp-1 text-sm font-bold leading-tight">{line.product.name}</h3>
                </div>
                {line.note && (
                  <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">📝 {line.note}</p>
                )}
                <div className="mt-auto flex items-center justify-between pt-2">
                  <span className="font-extrabold tnum">
                    {formatINR(line.product.price * line.quantity)}
                  </span>
                  <div className="inline-flex h-9 items-center rounded-xl bg-primary px-1 text-primary-foreground shadow-btn">
                    <button
                      onClick={() => setQuantity(line.product.id, line.quantity - 1)}
                      className="grid h-7 w-7 place-items-center rounded-lg transition active:scale-90 hover:bg-white/20"
                      aria-label="Decrease"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-5 text-center text-sm font-bold tnum">{line.quantity}</span>
                    <button
                      onClick={() => setQuantity(line.product.id, line.quantity + 1)}
                      className="grid h-7 w-7 place-items-center rounded-lg transition active:scale-90 hover:bg-white/20"
                      aria-label="Increase"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
              <button
                onClick={() => remove(line.product.id)}
                className="self-start text-muted-foreground transition hover:text-danger"
                aria-label="Remove"
              >
                <Trash2 className="h-[1.1rem] w-[1.1rem]" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>

        {/* Bill summary */}
        <div className="rounded-2xl border border-border bg-card p-4 shadow-soft">
          <h2 className="mb-3 text-sm font-bold">Bill details</h2>
          <Row label="Item total" value={formatINR(subtotal)} />
          <Row label={`GST (${Math.round(GST_RATE * 100)}%)`} value={formatINR(gst)} />
          <div className="my-2.5 border-t border-dashed border-border" />
          <Row label="To pay" value={formatINR(total)} bold />
          <p className="mt-2 text-xs text-muted-foreground">Have a coupon? Apply it at checkout.</p>
        </div>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-50 border-t border-border glass px-5 pb-[max(0.85rem,env(safe-area-inset-bottom))] pt-3">
        <div className="container flex items-center gap-4">
          <div className="leading-tight">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Total</p>
            <p className="font-display text-xl font-extrabold tnum">{formatINR(total)}</p>
          </div>
          <Link href="/checkout" className="flex-1">
            <Button className="h-13 w-full" size="lg">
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
    <div className={`flex items-center justify-between py-1 text-sm ${bold ? 'font-extrabold' : 'text-muted-foreground'}`}>
      <span>{label}</span>
      <span className={bold ? 'text-foreground tnum' : 'tnum'}>{value}</span>
    </div>
  );
}
