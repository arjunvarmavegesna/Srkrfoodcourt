'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Clock, Heart, Plus, Star, Minus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { formatINR, type Product } from '@srkr/shared';
import { FoodImage } from './food-image';
import { VegMark } from './ui/veg-badge';
import { useCartStore } from '@/store/cart';
import { cn } from '@/lib/utils';

export function ProductCard({ product, index = 0 }: { product: Product; index?: number }) {
  const add = useCartStore((s) => s.add);
  const setQuantity = useCartStore((s) => s.setQuantity);
  const line = useCartStore((s) => s.lines.find((l) => l.product.id === product.id));
  const qty = line?.quantity ?? 0;
  const [fav, setFav] = useState(false);

  const onAdd = () => {
    add(product, 1);
    toast.success(`${product.name} added`, { description: formatINR(product.price) });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.04, 0.3) }}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-card"
    >
      <Link href={`/product/${product.slug}`} className="relative block">
        <FoodImage
          src={product.imageUrl}
          alt={product.name}
          emoji={product.category?.emoji}
          className="aspect-[4/3] w-full"
        />
        {/* top badges */}
        <div className="pointer-events-none absolute left-2 top-2 flex flex-wrap gap-1">
          {product.isTrending && (
            <span className="rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur">
              🔥 Trending
            </span>
          )}
          {product.isSpecialToday && (
            <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-white">
              Today&apos;s Special
            </span>
          )}
        </div>
        {!product.isAvailable && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/70 backdrop-blur-[2px]">
            <span className="rounded-full bg-card px-3 py-1 text-xs font-semibold">Sold out</span>
          </div>
        )}
      </Link>

      <button
        onClick={() => setFav((v) => !v)}
        aria-label="Favorite"
        className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-white/85 shadow-sm backdrop-blur transition active:scale-90 dark:bg-card/85"
      >
        <Heart className={cn('h-4 w-4', fav ? 'fill-accent text-accent' : 'text-foreground/60')} />
      </button>

      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <div className="flex items-center gap-1.5">
          <VegMark type={product.foodType} />
          <h3 className="line-clamp-1 text-sm font-semibold">{product.name}</h3>
        </div>

        <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-0.5 font-medium text-amber-600">
            <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
            {product.rating.toFixed(1)}
          </span>
          <span className="inline-flex items-center gap-0.5">
            <Clock className="h-3 w-3" />
            {product.prepTimeMins}m
          </span>
        </div>

        <div className="mt-auto flex items-center justify-between pt-1.5">
          <span className="text-base font-bold">{formatINR(product.price)}</span>

          {qty === 0 ? (
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={onAdd}
              disabled={!product.isAvailable}
              className="inline-flex h-9 items-center gap-1 rounded-xl brand-gradient px-3 text-xs font-bold text-white shadow-glow disabled:opacity-40"
            >
              <Plus className="h-4 w-4" /> Add
            </motion.button>
          ) : (
            <div className="inline-flex h-9 items-center gap-1 rounded-xl bg-secondary px-1.5 font-bold text-secondary-foreground">
              <button
                onClick={() => setQuantity(product.id, qty - 1)}
                className="grid h-6 w-6 place-items-center rounded-lg hover:bg-background"
                aria-label="Decrease"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="w-5 text-center text-sm tabular-nums">{qty}</span>
              <button
                onClick={() => setQuantity(product.id, qty + 1)}
                className="grid h-6 w-6 place-items-center rounded-lg hover:bg-background"
                aria-label="Increase"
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
