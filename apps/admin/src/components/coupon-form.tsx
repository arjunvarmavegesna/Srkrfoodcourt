'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { COUPON_TYPES, type Coupon, type CouponType } from '@srkr/shared';
import { Modal, Field } from './modal';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { useSaveCoupon } from '@/lib/queries';
import { ApiError } from '@/lib/api';
import { cn } from '@/lib/utils';

const toDateInput = (iso?: string | null) => (iso ? iso.slice(0, 10) : '');

export function CouponForm({ open, onClose, coupon }: { open: boolean; onClose: () => void; coupon?: Coupon | null }) {
  const save = useSaveCoupon();
  const [code, setCode] = useState(coupon?.code ?? '');
  const [type, setType] = useState<CouponType>(coupon?.type ?? 'PERCENT');
  const [value, setValue] = useState(
    coupon ? (coupon.type === 'FLAT' ? (coupon.value / 100).toString() : coupon.value.toString()) : '',
  );
  const [minOrder, setMinOrder] = useState(coupon ? (coupon.minOrder / 100).toString() : '');
  const [maxDiscount, setMaxDiscount] = useState(coupon?.maxDiscount ? (coupon.maxDiscount / 100).toString() : '');
  const [usageLimit, setUsageLimit] = useState(coupon?.usageLimit?.toString() ?? '');
  const [expiresAt, setExpiresAt] = useState(toDateInput(coupon?.expiresAt));
  const [isActive, setIsActive] = useState(coupon?.isActive ?? true);

  const submit = async () => {
    if (code.trim().length < 3) return toast.error('Enter a coupon code');
    const v = type === 'FLAT' ? Math.round(parseFloat(value) * 100) : parseInt(value, 10);
    if (!Number.isFinite(v) || v <= 0) return toast.error('Enter a valid value');
    if (type === 'PERCENT' && v > 100) return toast.error('Percent cannot exceed 100');

    try {
      await save.mutateAsync({
        id: coupon?.id,
        data: {
          code: code.trim().toUpperCase(),
          type,
          value: v,
          minOrder: minOrder ? Math.round(parseFloat(minOrder) * 100) : 0,
          maxDiscount: type === 'PERCENT' && maxDiscount ? Math.round(parseFloat(maxDiscount) * 100) : null,
          usageLimit: usageLimit ? parseInt(usageLimit, 10) : null,
          expiresAt: expiresAt || null,
          isActive,
        },
      });
      toast.success(coupon ? 'Coupon updated' : 'Coupon created');
      onClose();
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : 'Could not save');
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={coupon ? 'Edit coupon' : 'New coupon'}>
      <div className="space-y-4">
        <Field label="Code"><Input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="STUDENT10" className="font-bold uppercase tracking-wide" /></Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Type">
            <div className="flex rounded-lg border border-input p-0.5">
              {COUPON_TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={cn('flex-1 rounded-md py-1.5 text-[13px] font-bold transition', type === t ? 'bg-primary text-primary-foreground' : 'text-muted-foreground')}
                >
                  {t === 'PERCENT' ? '% Off' : '₹ Flat'}
                </button>
              ))}
            </div>
          </Field>
          <Field label={type === 'PERCENT' ? 'Percent (%)' : 'Amount (₹)'}>
            <Input inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value.replace(/[^0-9.]/g, ''))} placeholder={type === 'PERCENT' ? '10' : '50'} />
          </Field>
          <Field label="Min order (₹)"><Input inputMode="decimal" value={minOrder} onChange={(e) => setMinOrder(e.target.value.replace(/[^0-9.]/g, ''))} placeholder="100" /></Field>
          {type === 'PERCENT' && (
            <Field label="Max discount (₹)"><Input inputMode="decimal" value={maxDiscount} onChange={(e) => setMaxDiscount(e.target.value.replace(/[^0-9.]/g, ''))} placeholder="50" /></Field>
          )}
          <Field label="Usage limit" hint="Blank = unlimited"><Input inputMode="numeric" value={usageLimit} onChange={(e) => setUsageLimit(e.target.value.replace(/\D/g, ''))} placeholder="100" /></Field>
          <Field label="Expires"><Input type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} /></Field>
        </div>

        <button type="button" onClick={() => setIsActive((v) => !v)} className={cn('flex w-full items-center justify-between rounded-lg border px-3 py-2.5 text-sm font-semibold transition', isActive ? 'border-primary/40 bg-primary/8' : 'border-border text-muted-foreground')}>
          Active
          <span className={cn('relative h-5 w-9 rounded-full transition-colors', isActive ? 'bg-primary' : 'bg-border')}>
            <span className={cn('absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all', isActive ? 'left-[1.15rem]' : 'left-0.5')} />
          </span>
        </button>

        <div className="flex gap-3 pt-1">
          <Button variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
          <Button className="flex-1" loading={save.isPending} onClick={submit}>{coupon ? 'Save' : 'Create coupon'}</Button>
        </div>
      </div>
    </Modal>
  );
}
