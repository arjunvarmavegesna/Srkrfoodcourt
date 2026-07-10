'use client';

import { motion } from 'framer-motion';
import { ArrowLeft, Clock, Flame, Minus, Plus, Star, Utensils } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { formatINR } from '@srkr/shared';
import { FoodImage } from '@/components/food-image';
import { VegMark } from '@/components/ui/veg-badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ProductRail } from '@/components/product-rail';
import { useProduct, useProducts } from '@/lib/queries';
import { useCartStore } from '@/store/cart';
import { FOOD_TYPE_META } from '@/lib/utils';

export default function ProductPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { data: product, isLoading, isError } = useProduct(slug);

  const add = useCartStore((s) => s.add);
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState('');

  const related = useProducts(
    product?.category?.slug
      ? { categorySlug: product.category.slug, available: true, limit: 8 }
      : {},
  );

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
        <p className="font-bold">Item not found</p>
        <Link href="/" className="font-bold text-primary">Back to menu</Link>
      </div>
    );
  }

  const onAdd = () => {
    add(product, qty, note.trim() || undefined);
    toast.success(`${qty} × ${product.name} added`, { description: formatINR(product.price * qty) });
    router.push('/');
  };

  const relatedItems = related.data?.data.filter((p) => p.id !== product.id).slice(0, 6) ?? [];
  const facts = [
    { icon: Clock, label: 'Prep time', value: `${product.prepTimeMins} min` },
    { icon: Star, label: 'Rating', value: `${product.rating.toFixed(1)} (${product.ratingCount})` },
    { icon: Utensils, label: 'Type', value: FOOD_TYPE_META[product.foodType].label },
  ];

  return (
    <div className="min-h-dvh pb-28">
      {/* Immersive image */}
      <div className="relative">
        <FoodImage
          src={product.imageUrl}
          alt={product.name}
          emoji={product.category?.emoji}
          className="aspect-[4/3] w-full"
          priority
        />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/25 to-transparent" />
        <button
          onClick={() => router.back()}
          className="absolute left-5 top-5 grid h-10 w-10 place-items-center rounded-full bg-card/90 text-foreground shadow-soft backdrop-blur transition active:scale-90"
          aria-label="Back"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
      </div>

      <motion.main
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 -mt-7 rounded-t-3xl bg-background"
      >
        <div className="container space-y-6 pt-6">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <VegMark type={product.foodType} />
              {product.isTrending && (
                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-bold text-primary">
                  🔥 Trending
                </span>
              )}
              {product.category && (
                <span className="text-xs font-semibold text-muted-foreground">{product.category.name}</span>
              )}
            </div>
            <h1 className="font-display text-[28px] font-extrabold leading-tight tracking-tight">
              {product.name}
            </h1>
            <p className="text-2xl font-extrabold tracking-tight text-primary tnum">
              {formatINR(product.price)}
            </p>
          </div>

          {/* Quick facts */}
          <div className="grid grid-cols-3 gap-2.5">
            {facts.map(({ icon: Icon, label, value }) => (
              <div key={label} className="rounded-2xl border border-border bg-card p-3 shadow-xs">
                <Icon className="h-4 w-4 text-primary" />
                <p className="mt-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {label}
                </p>
                <p className="text-sm font-bold leading-tight">{value}</p>
              </div>
            ))}
          </div>

          {product.description && (
            <div>
              <h2 className="mb-1.5 text-sm font-bold">About this dish</h2>
              <p className="text-sm leading-relaxed text-muted-foreground">{product.description}</p>
            </div>
          )}

          {product.ingredients.length > 0 && (
            <div>
              <h2 className="mb-2 flex items-center gap-1.5 text-sm font-bold">
                <Flame className="h-4 w-4 text-primary" /> What’s inside
              </h2>
              <div className="flex flex-wrap gap-2">
                {product.ingredients.map((ing) => (
                  <span
                    key={ing}
                    className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground shadow-xs"
                  >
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
              className="h-12 w-full rounded-xl border border-input bg-card px-4 text-sm shadow-xs outline-none transition-shadow focus-visible:border-primary focus-visible:shadow-focus"
            />
          </div>

          {relatedItems.length > 0 && (
            <div className="-mb-2">
              <h2 className="mb-3 font-display text-lg font-extrabold tracking-tight">You might also like</h2>
              <ProductRail products={relatedItems} />
            </div>
          )}
        </div>
      </motion.main>

      {/* Sticky add bar */}
      <div className="fixed inset-x-0 bottom-0 z-50 border-t border-border glass px-5 pb-[max(0.85rem,env(safe-area-inset-bottom))] pt-3">
        <div className="container flex items-center gap-3">
          <div className="inline-flex h-13 items-center rounded-2xl border border-border bg-card px-1.5 shadow-xs">
            <button
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              className="grid h-9 w-9 place-items-center rounded-xl text-foreground transition active:scale-90 hover:bg-muted"
              aria-label="Decrease"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="w-7 text-center font-extrabold tnum">{qty}</span>
            <button
              onClick={() => setQty((q) => Math.min(20, q + 1))}
              className="grid h-9 w-9 place-items-center rounded-xl text-foreground transition active:scale-90 hover:bg-muted"
              aria-label="Increase"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
          <Button onClick={onAdd} disabled={!product.isAvailable} className="h-13 flex-1" size="lg">
            {product.isAvailable ? <>Add • {formatINR(product.price * qty)}</> : 'Sold out'}
          </Button>
        </div>
      </div>
    </div>
  );
}
