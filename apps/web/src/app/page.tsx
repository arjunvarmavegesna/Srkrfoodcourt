'use client';

import { motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { Navbar } from '@/components/navbar';
import { BottomNav } from '@/components/bottom-nav';
import { FloatingCart } from '@/components/floating-cart';
import { SearchBar } from '@/components/search-bar';
import { CategoryPills } from '@/components/category-pills';
import { ProductCard } from '@/components/product-card';
import { ProductRail } from '@/components/product-rail';
import { FeaturedCard } from '@/components/featured-card';
import { ProductGridSkeleton } from '@/components/product-skeleton';
import { SectionHeader } from '@/components/section';
import { useCategories, useProducts } from '@/lib/queries';
import { useDebounce } from '@/hooks/use-debounce';
import { useAuthStore } from '@/store/auth';

const POPULAR_SEARCHES = ['Biryani', 'Dosa', 'Burger', 'Cold Coffee', 'Maggi', 'Paneer'];

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function mealPrompt(): string {
  const h = new Date().getHours();
  if (h < 11) return 'Ready for breakfast?';
  if (h < 16) return 'Ready for lunch?';
  if (h < 20) return 'Evening cravings?';
  return 'Late-night bites?';
}

export default function HomePage() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const q = useDebounce(search.trim(), 250);

  const user = useAuthStore((s) => s.user);
  const [hello, setHello] = useState('Welcome');
  const [prompt, setPrompt] = useState('What are you craving?');
  useEffect(() => {
    setHello(greeting());
    setPrompt(mealPrompt());
  }, []);

  const { data: categories } = useCategories();
  const trending = useProducts({ isTrending: true, available: true, limit: 8 });
  const specials = useProducts({ isSpecialToday: true, available: true, limit: 6 });
  const recommended = useProducts({ available: true, sort: 'popular', limit: 8 });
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
    return 'Everything on the menu';
  }, [q, category, categories]);

  return (
    <div className="min-h-dvh pb-28">
      <Navbar />

      <main className="container">
        {/* Greeting */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="pt-4"
        >
          <p className="text-[13px] font-semibold text-muted-foreground">
            {hello}
            {user?.name ? `, ${user.name.split(' ')[0]}` : ''} 👋
          </p>
          <h1 className="mt-0.5 font-display text-[26px] font-extrabold leading-tight tracking-tight">
            {prompt}
          </h1>
        </motion.div>

        {/* Search */}
        <div className="mt-3">
          <SearchBar value={search} onChange={setSearch} popular={POPULAR_SEARCHES} />
        </div>

        {/* Popular searches (above the fold discovery) */}
        {!search && (
          <div className="no-scrollbar -mx-5 mt-3 flex gap-2 overflow-x-auto px-5">
            {POPULAR_SEARCHES.map((s) => (
              <button
                key={s}
                onClick={() => setSearch(s)}
                className="shrink-0 rounded-full border border-border bg-card px-3 py-1.5 text-[13px] font-semibold text-muted-foreground shadow-xs transition active:scale-95 hover:text-foreground"
              >
                {s}
              </button>
            ))}
          </div>
        )}

        {/* Sticky category nav */}
        {categories && (
          <div className="sticky top-14 z-20 -mx-5 mt-3 border-b border-border/60 bg-background px-5 py-2">
            <CategoryPills categories={categories} active={category} onChange={setCategory} />
          </div>
        )}

        <div className="space-y-8 pt-6">
          {/* Editorial rails — hidden while searching/filtering */}
          {!isSearching && (
            <>
              {trending.data && trending.data.data.length > 0 && (
                <section>
                  <SectionHeader title="Trending on Campus 🔥" subtitle="What everyone’s ordering right now" />
                  <ProductRail products={trending.data.data} />
                </section>
              )}

              {specials.data && specials.data.data.length > 0 && (
                <section>
                  <SectionHeader title="Today’s Special ⭐" subtitle="Freshly picked for today" />
                  <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1">
                    {specials.data.data.map((p, i) => (
                      <div key={p.id} className="w-[82vw] shrink-0 snap-start sm:w-96">
                        <FeaturedCard product={p} index={i} />
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {recommended.data && recommended.data.data.length > 0 && (
                <section>
                  <SectionHeader title="Recommended for you" subtitle="Campus favourites" />
                  <ProductRail products={recommended.data.data} />
                </section>
              )}
            </>
          )}

          {/* Full / filtered menu */}
          <section>
            <SectionHeader
              title={menuTitle}
              subtitle={menu.data ? `${menu.data.meta.total} item${menu.data.meta.total === 1 ? '' : 's'}` : undefined}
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
        </div>
      </main>

      <FloatingCart />
      <BottomNav />
    </div>
  );
}

function EmptyState({ onReset }: { onReset: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed border-border py-16 text-center">
      <span className="text-5xl">🍽️</span>
      <p className="font-bold">Nothing matched your craving</p>
      <p className="text-sm text-muted-foreground">Try a different search or category.</p>
      <button onClick={onReset} className="mt-1 text-sm font-bold text-primary">
        Reset filters
      </button>
    </div>
  );
}
