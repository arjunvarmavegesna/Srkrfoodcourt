'use client';

import { useRef, useState } from 'react';
import { ImagePlus, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { FOOD_TYPES, type Category, type FoodType, type Product } from '@srkr/shared';
import { Modal, Field } from './modal';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { uploadImage, useSaveProduct, type AdminCategory } from '@/lib/queries';
import { ApiError } from '@/lib/api';
import { cn } from '@/lib/utils';

const FOOD_LABEL: Record<FoodType, string> = { VEG: '🥗 Veg', NON_VEG: '🍗 Non-veg', EGG: '🥚 Egg' };

export function ProductForm({
  open,
  onClose,
  product,
  categories,
}: {
  open: boolean;
  onClose: () => void;
  product?: Product | null;
  categories: (Category | AdminCategory)[];
}) {
  const save = useSaveProduct();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const [f, setF] = useState(() => ({
    name: product?.name ?? '',
    categoryId: product?.categoryId ?? categories[0]?.id ?? '',
    price: product ? (product.price / 100).toString() : '',
    prepTimeMins: product?.prepTimeMins?.toString() ?? '10',
    foodType: (product?.foodType ?? 'VEG') as FoodType,
    description: product?.description ?? '',
    ingredients: (product?.ingredients ?? []).join(', '),
    imageUrl: product?.imageUrl ?? '',
    isAvailable: product?.isAvailable ?? true,
    isPopular: product?.isPopular ?? false,
    isTrending: product?.isTrending ?? false,
    isSpecialToday: product?.isSpecialToday ?? false,
  }));
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((s) => ({ ...s, [k]: v }));

  const pickImage = async (file: File) => {
    setUploading(true);
    try {
      const url = await uploadImage(file);
      set('imageUrl', url);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const submit = async () => {
    if (f.name.trim().length < 2) return toast.error('Enter a product name');
    if (!f.categoryId) return toast.error('Pick a category');
    const price = Math.round(parseFloat(f.price) * 100);
    if (!Number.isFinite(price) || price < 0) return toast.error('Enter a valid price');

    const data = {
      name: f.name.trim(),
      categoryId: f.categoryId,
      price,
      prepTimeMins: parseInt(f.prepTimeMins, 10) || 10,
      foodType: f.foodType,
      description: f.description.trim() || null,
      ingredients: f.ingredients.split(',').map((s) => s.trim()).filter(Boolean),
      imageUrl: f.imageUrl.trim() || null,
      isAvailable: f.isAvailable,
      isPopular: f.isPopular,
      isTrending: f.isTrending,
      isSpecialToday: f.isSpecialToday,
    };

    try {
      await save.mutateAsync({ id: product?.id, data });
      toast.success(product ? 'Product updated' : 'Product added');
      onClose();
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'Could not save');
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={product ? 'Edit product' : 'New product'}>
      <div className="space-y-4">
        {/* image */}
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-xl border border-dashed border-border bg-muted text-muted-foreground transition hover:bg-muted/70"
          >
            {uploading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : f.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={f.imageUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              <ImagePlus className="h-6 w-6" />
            )}
          </button>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-semibold">Photo</p>
            <p className="text-xs text-muted-foreground">Upload (max 5MB) or paste a URL below.</p>
            <input
              value={f.imageUrl}
              onChange={(e) => set('imageUrl', e.target.value)}
              placeholder="https://…"
              className="mt-1.5 h-8 w-full rounded-lg border border-input bg-surface px-2.5 text-xs outline-none focus-visible:border-primary"
            />
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && pickImage(e.target.files[0])}
          />
        </div>

        <Field label="Name"><Input value={f.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Paneer Roll" /></Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Category">
            <select value={f.categoryId} onChange={(e) => set('categoryId', e.target.value)} className="h-10 w-full rounded-lg border border-input bg-surface px-3 text-sm outline-none focus-visible:border-primary">
              {categories.map((c) => <option key={c.id} value={c.id}>{c.emoji ? `${c.emoji} ` : ''}{c.name}</option>)}
            </select>
          </Field>
          <Field label="Type">
            <select value={f.foodType} onChange={(e) => set('foodType', e.target.value as FoodType)} className="h-10 w-full rounded-lg border border-input bg-surface px-3 text-sm outline-none focus-visible:border-primary">
              {FOOD_TYPES.map((t) => <option key={t} value={t}>{FOOD_LABEL[t]}</option>)}
            </select>
          </Field>
          <Field label="Price (₹)"><Input inputMode="decimal" value={f.price} onChange={(e) => set('price', e.target.value.replace(/[^0-9.]/g, ''))} placeholder="99" /></Field>
          <Field label="Prep time (min)"><Input inputMode="numeric" value={f.prepTimeMins} onChange={(e) => set('prepTimeMins', e.target.value.replace(/\D/g, ''))} placeholder="10" /></Field>
        </div>

        <Field label="Description">
          <textarea value={f.description} onChange={(e) => set('description', e.target.value)} rows={2} placeholder="Short, appetising description" className="w-full rounded-lg border border-input bg-surface px-3 py-2 text-sm outline-none focus-visible:border-primary" />
        </Field>
        <Field label="Ingredients" hint="Comma separated"><Input value={f.ingredients} onChange={(e) => set('ingredients', e.target.value)} placeholder="Paneer, onion, mint" /></Field>

        <div className="grid grid-cols-2 gap-2">
          <Toggle label="Available" checked={f.isAvailable} onChange={(v) => set('isAvailable', v)} />
          <Toggle label="Popular" checked={f.isPopular} onChange={(v) => set('isPopular', v)} />
          <Toggle label="Trending" checked={f.isTrending} onChange={(v) => set('isTrending', v)} />
          <Toggle label="Today's Special" checked={f.isSpecialToday} onChange={(v) => set('isSpecialToday', v)} />
        </div>

        <div className="flex gap-3 pt-1">
          <Button variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
          <Button className="flex-1" loading={save.isPending} onClick={submit}>{product ? 'Save changes' : 'Add product'}</Button>
        </div>
      </div>
    </Modal>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={cn(
        'flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-[13px] font-semibold transition',
        checked ? 'border-primary/40 bg-primary/8 text-foreground' : 'border-border text-muted-foreground hover:bg-muted',
      )}
    >
      {label}
      <span className={cn('relative h-5 w-9 rounded-full transition-colors', checked ? 'bg-primary' : 'bg-border')}>
        <span className={cn('absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all', checked ? 'left-[1.15rem]' : 'left-0.5')} />
      </span>
    </button>
  );
}
