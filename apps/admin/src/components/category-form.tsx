'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import type { Category } from '@srkr/shared';
import { Modal, Field } from './modal';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { useSaveCategory } from '@/lib/queries';
import { ApiError } from '@/lib/api';
import { cn } from '@/lib/utils';

export function CategoryForm({
  open,
  onClose,
  category,
}: {
  open: boolean;
  onClose: () => void;
  category?: Category | null;
}) {
  const save = useSaveCategory();
  const [name, setName] = useState(category?.name ?? '');
  const [emoji, setEmoji] = useState(category?.emoji ?? '');
  const [sortOrder, setSortOrder] = useState(category?.sortOrder?.toString() ?? '0');
  const [isActive, setIsActive] = useState(category?.isActive ?? true);

  const submit = async () => {
    if (name.trim().length < 2) return toast.error('Enter a category name');
    try {
      await save.mutateAsync({
        id: category?.id,
        data: {
          name: name.trim(),
          emoji: emoji.trim() || null,
          sortOrder: parseInt(sortOrder, 10) || 0,
          isActive,
        },
      });
      toast.success(category ? 'Category updated' : 'Category added');
      onClose();
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'Could not save');
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={category ? 'Edit category' : 'New category'}>
      <div className="space-y-4">
        <div className="grid grid-cols-[76px_1fr] gap-3">
          <Field label="Emoji"><Input value={emoji} onChange={(e) => setEmoji(e.target.value)} placeholder="🍛" className="text-center text-lg" maxLength={4} /></Field>
          <Field label="Name"><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Rolls & Wraps" /></Field>
        </div>
        <Field label="Sort order" hint="Lower shows first"><Input inputMode="numeric" value={sortOrder} onChange={(e) => setSortOrder(e.target.value.replace(/[^0-9]/g, ''))} /></Field>
        <button
          type="button"
          onClick={() => setIsActive((v) => !v)}
          className={cn(
            'flex w-full items-center justify-between rounded-lg border px-3 py-2.5 text-sm font-semibold transition',
            isActive ? 'border-primary/40 bg-primary/8' : 'border-border text-muted-foreground hover:bg-muted',
          )}
        >
          Visible to students
          <span className={cn('relative h-5 w-9 rounded-full transition-colors', isActive ? 'bg-primary' : 'bg-border')}>
            <span className={cn('absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all', isActive ? 'left-[1.15rem]' : 'left-0.5')} />
          </span>
        </button>
        <div className="flex gap-3 pt-1">
          <Button variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
          <Button className="flex-1" loading={save.isPending} onClick={submit}>{category ? 'Save changes' : 'Add category'}</Button>
        </div>
      </div>
    </Modal>
  );
}
