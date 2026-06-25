import type { FoodType } from '@srkr/shared';
import { FOOD_TYPE_META } from '@/lib/utils';
import { cn } from '@/lib/utils';

/** The familiar square veg/non-veg indicator. */
export function VegMark({ type, className }: { type: FoodType; className?: string }) {
  const meta = FOOD_TYPE_META[type];
  return (
    <span
      className={cn('inline-flex h-4 w-4 items-center justify-center rounded-[4px] border-2', className)}
      style={{ borderColor: meta.dot }}
      aria-label={meta.label}
      title={meta.label}
    >
      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: meta.dot }} />
    </span>
  );
}
