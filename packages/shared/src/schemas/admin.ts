import { z } from 'zod';
import { COUPON_TYPES, ROLES } from '../constants';

// ──────────── coupons ────────────

export const couponSchema = z.object({
  id: z.string(),
  code: z.string(),
  type: z.enum(COUPON_TYPES),
  value: z.number().int(), // PERCENT: 1-100 ; FLAT: paise
  maxDiscount: z.number().int().nullable().optional(),
  minOrder: z.number().int(),
  usageLimit: z.number().int().nullable().optional(),
  usedCount: z.number().int(),
  isActive: z.boolean(),
  expiresAt: z.string().nullable().optional(),
});
export type Coupon = z.infer<typeof couponSchema>;

export const createCouponSchema = z.object({
  code: z.string().trim().toUpperCase().min(3).max(24),
  type: z.enum(COUPON_TYPES),
  value: z.number().int().positive(),
  maxDiscount: z.number().int().positive().nullish(),
  minOrder: z.number().int().nonnegative().default(0),
  usageLimit: z.number().int().positive().nullish(),
  isActive: z.boolean().default(true),
  expiresAt: z.string().nullish(),
});
export type CreateCouponInput = z.infer<typeof createCouponSchema>;
export const updateCouponSchema = createCouponSchema.partial();
export type UpdateCouponInput = z.infer<typeof updateCouponSchema>;

// ──────────── staff / users ────────────

const STAFF_ROLES = ['SUPER_ADMIN', 'ADMIN', 'KITCHEN_STAFF', 'CASHIER'] as const;

export const createStaffSchema = z.object({
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit number'),
  name: z.string().trim().max(60).optional(),
  role: z.enum(STAFF_ROLES),
});
export type CreateStaffInput = z.infer<typeof createStaffSchema>;

export const updateStaffSchema = z.object({
  role: z.enum(ROLES).optional(),
  isBlocked: z.boolean().optional(),
});
export type UpdateStaffInput = z.infer<typeof updateStaffSchema>;

export interface StaffMember {
  id: string;
  phone: string;
  name: string | null;
  role: (typeof ROLES)[number];
  isBlocked: boolean;
  createdAt: string;
}

export interface CustomerRow {
  id: string;
  phone: string;
  name: string | null;
  isBlocked: boolean;
  orders: number;
  spend: number; // paise
  createdAt: string;
}

export interface CustomerDetail extends CustomerRow {
  favourites: { name: string; quantity: number }[];
  history: {
    id: string;
    orderNumber: string;
    tokenNumber: number;
    total: number;
    status: string;
    createdAt: string;
  }[];
}

export interface AuditEntry {
  id: string;
  action: string;
  entity: string;
  entityId: string | null;
  actorName: string | null;
  metadata: unknown;
  createdAt: string;
}
