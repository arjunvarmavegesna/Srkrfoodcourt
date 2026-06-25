'use client';

import { motion } from 'framer-motion';
import { Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Navbar } from '@/components/navbar';
import { FloatingCart } from '@/components/floating-cart';
import { CategoryPills } from '@/components/category-pills';
import { ProductCard } from '@/components/product-card';
import { ProductRail } from '@/components/product-rail';
import { ProductGridSkeleton } from '@/components/product-skeleton';
import { SectionHeader } from '@/components/section';
import { useCategories, useProducts } from '@/lib/queries';
import { useDebounce } from '@/hooks/use-debounce';

const POPULAR_SEARCHES = ['Biryani', 'Dosa', 'Burger', 'Cold Coffee', 'Maggi'];

export default function HomePage() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const q = useDebounce(search.trim(), 300);

  const { data: categories } = useCategories();
  const trending = useProducts({ isTrending: true, available: true, limit: 8 });
  const specials = useProducts({ isSpecialToday: true, available: true, limit: 8 });
  const menu = useProducts({
    q: q || undefined,
    categorySlug: category ?? undefined,
    available: true,
    sort: 'popular',
    limit: 40,
  });

  const isSearching = q.length > 0 || category !== null;
  const menuTitle = useMemo(() => {
    if (q) return `Results for “${q}”`;
    if (category) return categories?.find((c) => c.slug === category)?.name ?? 'Menu';
    return 'Full Menu';
  }, [q, category, categories]);

  return (
    <div className="min-h-dvh pb-28">
      <Navbar />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 brand-gradient opacity-[0.12]" />
        <div className="container relative py-7">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1 text-xs font-bold text-secondary-foreground">
              🔥 Trending on campus today
            </span>
            <h1 className="mt-3 font-display text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
              Good Food. <span className="brand-text">Great Mood.</span>
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Skip the queue — order, pay and pick up with a token.
            </p>
          </motion.div>

          {/* Search */}
          <div className="sticky top-16 z-30 mt-4">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search for biryani, dosa, coffee…"
                className="h-13 w-full rounded-2xl border border-border bg-card pl-12 pr-11 text-sm shadow-card outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  className="absolute right-3 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full bg-muted"
                  aria-label="Clear"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            {!search && (
              <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto">
                {POPULAR_SEARCHES.map((s) => (
                  <button
                    key={s}
                    onClick={() => setSearch(s)}
                    className="shrink-0 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground hover:bg-muted"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      <main className="container space-y-7 py-2">
        {/* Categories */}
        {categories && (
          <div className="sticky top-[8.5rem] z-20 -mx-4 bg-background/80 px-0 py-1 backdrop-blur">
            <CategoryPills categories={categories} active={category} onChange={setCategory} />
          </div>
        )}

        {/* Rails — hidden while searching/filtering */}
        {!isSearching && (
          <>
            {trending.data && trending.data.data.length > 0 && (
              <section>
                <SectionHeader title="Trending on Campus 🔥" subtitle="What everyone's ordering" />
                <ProductRail products={trending.data.data} />
              </section>
            )}
            {specials.data && specials.data.data.length > 0 && (
              <section>
                <SectionHeader title="Today's Specials" subtitle="Fresh picks for today" />
                <ProductRail products={specials.data.data} />
              </section>
            )}
          </>
        )}

        {/* Full / filtered menu */}
        <section>
          <SectionHeader
            title={menuTitle}
            subtitle={menu.data ? `${menu.data.meta.total} items` : undefined}
          />
          {menu.isLoading ? (
            <ProductGridSkeleton count={8} />
          ) : menu.data && menu.data.data.length > 0 ? (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
              {menu.data.data.map((p, i) => (
                <ProductCard key={p.id} product={p} index={i} />
              ))}
            </div>
          ) : (
            <EmptyState onReset={() => { setSearch(''); setCategory(null); }} />
          )}
        </section>
      </main>

      <FloatingCart />
    </div>
  );
}

function EmptyState({ onReset }: { onReset: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border py-14 text-center">
      <span className="text-5xl">🍽️</span>
      <p className="font-semibold">Nothing matched your craving</p>
      <p className="text-sm text-muted-foreground">Try a different search or category.</p>
      <button onClick={onReset} className="text-sm font-semibold text-primary">
        Reset filters
      </button>
    </div>
  );
}
