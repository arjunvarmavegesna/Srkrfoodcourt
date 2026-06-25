import { BadRequestException } from '@nestjs/common';
import type { Coupon } from '@prisma/client';
import { GST_RATE } from '@srkr/shared';

export interface PricedLine {
  subtotal: number;
}

/** Compute discount (in paise) for a coupon against a subtotal. Validates eligibility. */
export function computeDiscount(coupon: Coupon | null, subtotal: number): number {
  if (!coupon) return 0;

  if (!coupon.isActive) throw new BadRequestException('Coupon is not active');
  if (coupon.expiresAt && coupon.expiresAt < new Date()) {
    throw new BadRequestException('Coupon has expired');
  }
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    throw new BadRequestException('Coupon usage limit reached');
  }
  if (subtotal < coupon.minOrder) {
    throw new BadRequestException('Order total too low for this coupon');
  }

  let discount =
    coupon.type === 'PERCENT' ? Math.floor((subtotal * coupon.value) / 100) : coupon.value;

  if (coupon.type === 'PERCENT' && coupon.maxDiscount) {
    discount = Math.min(discount, coupon.maxDiscount);
  }
  return Math.min(discount, subtotal);
}

/** subtotal → { gst, total } after a discount. GST charged on post-discount amount. */
export function computeTotals(subtotal: number, discount: number) {
  const taxable = Math.max(0, subtotal - discount);
  const gst = Math.round(taxable * GST_RATE);
  const total = taxable + gst;
  return { gst, total };
}
