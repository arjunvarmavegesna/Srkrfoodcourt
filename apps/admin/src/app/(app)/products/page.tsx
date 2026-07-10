'use client';

import { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2, UtensilsCrossed } from 'lucide-react';
import { toast } from 'sonner';
import { formatINR, type Product } from '@srkr/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { ProductForm } from '@/components/product-form';
import {
  useAdminCategories,
  useAdminProducts,
  useDeleteProduct,
  useSaveProduct,
} from '@/lib/queries';
import { useRequireRole } from '@/hooks/use-require-role';
import { useDebounce } from '@/hooks/use-debounce';
import { ApiError } from '@/lib/api';
import { cn } from '@/lib/utils';

export default function ProductsPage() {
  const { ready } = useRequireRole(['SUPER_ADMIN', 'ADMIN']);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');
  const [editing, setEditing] = useState<Product | null>(null);
  const [creating, setCreating] = useState(false);
  const debouncedQ = useDebounce(q, 300);

  const { data: categories } = useAdminCategories();
  const { data, isLoading } = useAdminProducts({
    q: debouncedQ || undefined,
    categorySlug: cat === 'all' ? undefined : cat,
    limit: 60,
  });
  const save = useSaveProduct();
  const del = useDeleteProduct();

  const products = data?.data ?? [];
  const catOptions = useMemo(() => categories ?? [], [categories]);

  if (!ready) return null;

  const toggleAvailable = (p: Product) =>
    save.mutate({ id: p.id, data: { isAvailable: !p.isAvailable } });

  const remove = async (p: Product) => {
    if (!confirm(`Delete "${p.name}"? This can't be undone.`)) return;
    try {
      await del.mutateAsync(p.id);
      toast.success('Product deleted');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'Could not delete');
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <UtensilsCrossed className="h-6 w-6 text-primary" />
          <h1 className="text-2xl font-extrabold tracking-tight">Products</h1>
          {data && <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-bold text-muted-foreground tnum">{data.meta.total}</span>}
        </div>
        <Button onClick={() => setCreating(true)} disabled={!catOptions.length}><Plus className="h-4 w-4" /> New product</Button>
      </div>

      <div className="mb-4 flex flex-wrap gap-2.5">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products" className="pl-9" />
        </div>
        <select value={cat} onChange={(e) => setCat(e.target.value)} className="h-10 rounded-lg border border-input bg-surface px-3 text-sm font-medium outline-none focus-visible:border-primary">
          <option value="all">All categories</option>
          {catOptions.map((c) => <option key={c.id} value={c.slug}>{c.emoji ? `${c.emoji} ` : ''}{c.name}</option>)}
        </select>
      </div>

      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-28 w-full rounded-xl" />)}</div>
      ) : products.length ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <div key={p.id} className={cn('flex gap-3 rounded-xl border border-border bg-surface p-3 shadow-soft', !p.isAvailable && 'opacity-70')}>
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-muted">
                {p.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.imageUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  <div className="grid h-full w-full place-items-center text-muted-foreground"><UtensilsCrossed className="h-6 w-6" /></div>
                )}
              </div>
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold">{p.name}</p>
                    <p className="text-xs text-muted-foreground">{p.category?.name}</p>
                  </div>
                  <span className="shrink-0 text-sm font-extrabold tnum">{formatINR(p.price)}</span>
                </div>
                <div className="mt-1 flex flex-wrap gap-1">
                  {p.isPopular && <Badge variant="primary">Popular</Badge>}
                  {p.isTrending && <Badge variant="warning">Trending</Badge>}
                  {p.isSpecialToday && <Badge variant="success">Special</Badge>}
                  {!p.isAvailable && <Badge variant="danger">Out of stock</Badge>}
                </div>
                <div className="mt-auto flex items-center gap-1 pt-2">
                  <button onClick={() => toggleAvailable(p)} className="mr-auto text-xs font-bold text-muted-foreground hover:text-foreground">
                    {p.isAvailable ? 'Mark out of stock' : 'Mark in stock'}
                  </button>
                  <button onClick={() => setEditing(p)} className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground transition hover:bg-muted hover:text-foreground" aria-label="Edit"><Pencil className="h-4 w-4" /></button>
                  <button onClick={() => remove(p)} className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground transition hover:bg-danger/10 hover:text-danger" aria-label="Delete"><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border py-16 text-center">
          <span className="text-4xl">🍽️</span>
          <p className="font-bold">No products yet</p>
          <Button onClick={() => setCreating(true)} disabled={!catOptions.length} className="mt-1"><Plus className="h-4 w-4" /> Add your first product</Button>
        </div>
      )}

      {(creating || editing) && (
        <ProductForm
          open
          product={editing}
          categories={catOptions}
          onClose={() => { setCreating(false); setEditing(null); }}
        />
      )}
    </div>
  );
}
