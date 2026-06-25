'use client';

import { motion } from 'framer-motion';
import { ArrowLeft, Clock, Minus, Plus, Star } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { formatINR } from '@srkr/shared';
import { FoodImage } from '@/components/food-image';
import { VegMark } from '@/components/ui/veg-badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useProduct } from '@/lib/queries';
import { useCartStore } from '@/store/cart';

export default function ProductPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { data: product, isLoading, isError } = useProduct(slug);

  const add = useCartStore((s) => s.add);
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState('');

  if (isLoading) {
    return (
      <div className="min-h-dvh">
        <Skeleton className="aspect-[4/3] w-full rounded-none" />
        <div className="container space-y-3 py-5">
          <Skeleton className="h-7 w-2/3" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
        </div>
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div className="grid min-h-dvh place-items-center gap-3 px-4 text-center">
        <span className="text-5xl">😕</span>
        <p className="font-semibold">Item not found</p>
        <Link href="/" className="font-semibold text-primary">Back to menu</Link>
      </div>
    );
  }

  const onAdd = () => {
    add(product, qty, note.trim() || undefined);
    toast.success(`${qty} × ${product.name} added`);
    router.push('/');
  };

  return (
    <div className="min-h-dvh pb-28">
      <div className="relative">
        <FoodImage
          src={product.imageUrl}
          alt={product.name}
          emoji={product.category?.emoji}
          className="aspect-[4/3] w-full"
          priority
        />
        <button
          onClick={() => router.back()}
          className="absolute left-4 top-4 grid h-10 w-10 place-items-center rounded-full glass shadow-sm"
          aria-label="Back"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
      </div>

      <motion.main
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="container -mt-6 space-y-5 rounded-t-3xl bg-background pt-6"
      >
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <VegMark type={product.foodType} />
            {product.isTrending && (
              <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-bold">🔥 Trending</span>
            )}
            {product.category && (
              <span className="text-xs text-muted-foreground">{product.category.name}</span>
            )}
          </div>
          <h1 className="font-display text-2xl font-extrabold leading-tight">{product.name}</h1>
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
              <Star className="h-4 w-4 fill-amber-500 text-amber-500" />
              {product.rating.toFixed(1)} ({product.ratingCount})
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-4 w-4" /> {product.prepTimeMins} min
            </span>
          </div>
        </div>

        {product.description && (
          <p className="text-sm leading-relaxed text-muted-foreground">{product.description}</p>
        )}

        {product.ingredients.length > 0 && (
          <div>
            <h2 className="mb-2 text-sm font-bold">Ingredients</h2>
            <div className="flex flex-wrap gap-2">
              {product.ingredients.map((ing) => (
                <span key={ing} className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
                  {ing}
                </span>
              ))}
            </div>
          </div>
        )}

        <div>
          <h2 className="mb-2 text-sm font-bold">Any special instructions?</h2>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value.slice(0, 140))}
            placeholder="e.g. Extra spicy, no onion"
            className="h-12 w-full rounded-xl border border-input bg-card px-4 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
      </motion.main>

      {/* sticky add bar */}
      <div className="fixed inset-x-0 bottom-0 z-50 glass border-t border-border px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
        <div className="container flex items-center gap-3">
          <div className="inline-flex h-12 items-center gap-1 rounded-xl bg-secondary px-1.5">
            <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="grid h-9 w-9 place-items-center rounded-lg hover:bg-background" aria-label="Decrease">
              <Minus className="h-4 w-4" />
            </button>
            <span className="w-6 text-center font-bold tabular-nums">{qty}</span>
            <button onClick={() => setQty((q) => Math.min(20, q + 1))} className="grid h-9 w-9 place-items-center rounded-lg hover:bg-background" aria-label="Increase">
              <Plus className="h-4 w-4" />
            </button>
          </div>
          <Button onClick={onAdd} disabled={!product.isAvailable} className="h-12 flex-1" size="lg">
            {product.isAvailable ? (
              <>Add {qty} • {formatINR(product.price * qty)}</>
            ) : (
              'Sold out'
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
