'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Clock, Minus, Plus, Star } from 'lucide-react';
import { toast } from 'sonner';
import { formatINR, type Product } from '@srkr/shared';
import { FoodImage } from './food-image';
import { VegMark } from './ui/veg-badge';
import { Badge } from './ui/badge';
import { useCartStore } from '@/store/cart';

export function ProductCard({ product, index = 0 }: { product: Product; index?: number }) {
  const add = useCartStore((s) => s.add);
  const setQuantity = useCartStore((s) => s.setQuantity);
  const line = useCartStore((s) => s.lines.find((l) => l.product.id === product.id));
  const qty = line?.quantity ?? 0;

  const onAdd = () => {
    add(product, 1);
    toast.success(`${product.name} added`, { description: formatINR(product.price) });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.03, 0.25), ease: [0.22, 1, 0.36, 1] }}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-soft transition-[transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:shadow-pop"
    >
      {/* photography dominates — ~70% of the card */}
      <Link href={`/product/${product.slug}`} className="relative block aspect-[4/3] overflow-hidden">
        <FoodImage
          src={product.imageUrl}
          alt={product.name}
          emoji={product.category?.emoji}
          className="h-full w-full"
        />
        <div className="pointer-events-none absolute left-2.5 top-2.5 flex gap-1.5">
          {product.isTrending && <Badge variant="glass">🔥 Trending</Badge>}
          {!product.isTrending && product.isSpecialToday && (
            <Badge variant="accent">Today&apos;s Special</Badge>
          )}
        </div>
        {!product.isAvailable && (
          <div className="absolute inset-0 grid place-items-center bg-background/80">
            <span className="rounded-full bg-card px-3 py-1 text-xs font-bold shadow-soft">Sold out</span>
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <div className="flex items-center gap-1.5">
          <VegMark type={product.foodType} />
          <h3 className="line-clamp-1 text-sm font-semibold tracking-tight">{product.name}</h3>
        </div>

        <div className="flex items-center gap-2.5 text-[11px] font-medium text-muted-foreground">
          <span className="inline-flex items-center gap-0.5">
            <Star className="h-3 w-3 fill-accent text-accent" />
            <span className="text-foreground/80">{product.rating.toFixed(1)}</span>
          </span>
          <span className="inline-flex items-center gap-0.5">
            <Clock className="h-3 w-3" />
            {product.prepTimeMins} min
          </span>
        </div>

        <div className="mt-auto flex items-center justify-between pt-1.5">
          <span className="text-[15px] font-extrabold tracking-tight tnum">
            {formatINR(product.price)}
          </span>

          {qty === 0 ? (
            <button
              onClick={onAdd}
              disabled={!product.isAvailable}
              className="inline-flex h-9 items-center gap-1 rounded-xl bg-primary px-3 text-xs font-bold text-primary-foreground shadow-btn transition active:scale-90 hover:bg-primary/92 disabled:opacity-40"
              aria-label={`Add ${product.name}`}
            >
              <Plus className="h-4 w-4" /> Add
            </button>
          ) : (
            <div className="inline-flex h-9 animate-scale-in items-center rounded-xl bg-primary px-1 text-primary-foreground shadow-btn">
              <button
                onClick={() => setQuantity(product.id, qty - 1)}
                className="grid h-7 w-7 place-items-center rounded-lg transition active:scale-90 hover:bg-white/20"
                aria-label="Decrease quantity"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="w-5 text-center text-sm font-bold tnum">{qty}</span>
              <button
                onClick={() => setQuantity(product.id, qty + 1)}
                className="grid h-7 w-7 place-items-center rounded-lg transition active:scale-90 hover:bg-white/20"
                aria-label="Increase quantity"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
