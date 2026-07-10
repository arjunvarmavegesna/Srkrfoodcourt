'use client';

import { useState } from 'react';
import { FolderTree, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import type { Category } from '@srkr/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { CategoryForm } from '@/components/category-form';
import {
  useAdminCategories,
  useDeleteCategory,
  useSaveCategory,
  type AdminCategory,
} from '@/lib/queries';
import { useRequireRole } from '@/hooks/use-require-role';
import { ApiError } from '@/lib/api';
import { cn } from '@/lib/utils';

export default function CategoriesPage() {
  const { ready } = useRequireRole(['SUPER_ADMIN', 'ADMIN']);
  const { data, isLoading } = useAdminCategories();
  const save = useSaveCategory();
  const del = useDeleteCategory();
  const [editing, setEditing] = useState<Category | null>(null);
  const [creating, setCreating] = useState(false);

  if (!ready) return null;

  const toggle = (c: AdminCategory) => save.mutate({ id: c.id, data: { isActive: !c.isActive } });
  const remove = async (c: AdminCategory) => {
    if (!confirm(`Delete category "${c.name}"?`)) return;
    try {
      await del.mutateAsync(c.id);
      toast.success('Category deleted');
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'Could not delete');
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <FolderTree className="h-6 w-6 text-primary" />
          <h1 className="text-2xl font-extrabold tracking-tight">Categories</h1>
        </div>
        <Button onClick={() => setCreating(true)}><Plus className="h-4 w-4" /> New category</Button>
      </div>

      {isLoading ? (
        <div className="space-y-2">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-xl" />)}</div>
      ) : data && data.length ? (
        <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-soft">
          {data.map((c, i) => (
            <div key={c.id} className={cn('flex items-center gap-3 px-4 py-3', i > 0 && 'border-t border-border')}>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-muted text-lg">{c.emoji || '🍽️'}</span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate text-sm font-bold">{c.name}</p>
                  {!c.isActive && <Badge variant="neutral">Hidden</Badge>}
                </div>
                <p className="text-xs text-muted-foreground">{c.productCount} item{c.productCount === 1 ? '' : 's'} · sort {c.sortOrder}</p>
              </div>
              <button onClick={() => toggle(c)} title={c.isActive ? 'Hide' : 'Show'} className={cn('relative h-5 w-9 shrink-0 rounded-full transition-colors', c.isActive ? 'bg-primary' : 'bg-border')}>
                <span className={cn('absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all', c.isActive ? 'left-[1.15rem]' : 'left-0.5')} />
              </button>
              <button onClick={() => setEditing(c)} className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground transition hover:bg-muted hover:text-foreground" aria-label="Edit"><Pencil className="h-4 w-4" /></button>
              <button onClick={() => remove(c)} className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground transition hover:bg-danger/10 hover:text-danger" aria-label="Delete"><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border py-16 text-center">
          <span className="text-4xl">📂</span>
          <p className="font-bold">No categories yet</p>
        </div>
      )}

      {(creating || editing) && (
        <CategoryForm open category={editing} onClose={() => { setCreating(false); setEditing(null); }} />
      )}
    </div>
  );
}
