'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Clock, Plus, Star } from 'lucide-react';
import { toast } from 'sonner';
import { formatINR, type Product } from '@srkr/shared';
import { FoodImage } from './food-image';
import { VegMark } from './ui/veg-badge';
import { useCartStore } from '@/store/cart';

/** Large immersive editorial card — full-bleed photography with a text scrim. */
export function FeaturedCard({ product, index = 0 }: { product: Product; index?: number }) {
  const add = useCartStore((s) => s.add);

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: Math.min(index * 0.06, 0.3), ease: [0.22, 1, 0.36, 1] }}
      className="group relative aspect-[16/11] overflow-hidden rounded-3xl border border-border bg-card shadow-card"
    >
      <Link href={`/product/${product.slug}`} className="absolute inset-0">
        <FoodImage src={product.imageUrl} alt={product.name} emoji={product.category?.emoji} className="h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
      </Link>

      <div className="pointer-events-none absolute left-4 top-4 flex items-center gap-1.5">
        <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-[11px] font-bold text-accent-foreground">
          ⭐ Special today
        </span>
      </div>

      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4">
        <div className="min-w-0 text-white">
          <div className="mb-1 flex items-center gap-2 text-[12px] font-medium text-white/85">
            <span className="inline-flex items-center gap-1">
              <Star className="h-3.5 w-3.5 fill-accent text-accent" />
              {product.rating.toFixed(1)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {product.prepTimeMins} min
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <VegMark type={product.foodType} className="bg-white/90" />
            <h3 className="truncate font-display text-xl font-extrabold tracking-tight">{product.name}</h3>
          </div>
          <p className="mt-0.5 text-[15px] font-bold tnum">{formatINR(product.price)}</p>
        </div>

        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={() => {
            add(product, 1);
            toast.success(`${product.name} added`, { description: formatINR(product.price) });
          }}
          disabled={!product.isAvailable}
          className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-btn transition hover:bg-primary/92 disabled:opacity-40"
          aria-label={`Add ${product.name}`}
        >
          <Plus className="h-5 w-5" />
        </motion.button>
      </div>
    </motion.div>
  );
}
