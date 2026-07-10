import { z } from 'zod';
import { ORDER_STATUSES, PAYMENT_STATUSES } from '../constants';

export const cartItemInputSchema = z.object({
  productId: z.string(),
  quantity: z.number().int().min(1).max(20),
  /** free-text customization e.g. "extra spicy, no onion" */
  note: z.string().max(140).optional(),
});

export const createOrderSchema = z.object({
  customerName: z.string().trim().min(2, 'Name is required').max(60),
  items: z.array(cartItemInputSchema).min(1, 'Cart is empty'),
  couponCode: z.string().trim().toUpperCase().optional(),
});
export type CreateOrderInput = z.infer<typeof createOrderSchema>;

export const orderItemSchema = z.object({
  id: z.string(),
  productId: z.string(),
  name: z.string(),
  imageUrl: z.string().nullable().optional(),
  unitPrice: z.number().int(),
  quantity: z.number().int(),
  note: z.string().nullable().optional(),
});

export const orderSchema = z.object({
  id: z.string(),
  orderNumber: z.string(),
  tokenNumber: z.number().int(),
  status: z.enum(ORDER_STATUSES),
  customerName: z.string(),
  items: z.array(orderItemSchema),
  subtotal: z.number().int(),
  gst: z.number().int(),
  discount: z.number().int(),
  total: z.number().int(),
  paymentStatus: z.enum(PAYMENT_STATUSES),
  estimatedMins: z.number().int(),
  createdAt: z.string(),
  acceptedAt: z.string().nullable().optional(),
  readyAt: z.string().nullable().optional(),
  collectedAt: z.string().nullable().optional(),
  /** 4-digit pickup code — only returned to the order owner (never to staff). */
  pickupOtp: z.string().nullable().optional(),
});
export type Order = z.infer<typeof orderSchema>;

/** Billing-clerk pickup verification (student shows the code; clerk enters it). */
export const verifyPickupSchema = z.object({
  otp: z.string().regex(/^\d{4}$/, 'Enter the 4-digit pickup code'),
});
export type VerifyPickupInput = z.infer<typeof verifyPickupSchema>;

/** Admin orders table — search / filter / sort / paginate. */
export const ORDER_SORTS = ['newest', 'oldest', 'amount_high', 'amount_low'] as const;
export type OrderSort = (typeof ORDER_SORTS)[number];

export const manageOrdersQuerySchema = z.object({
  status: z.string().optional(), // OrderStatus or 'all'
  payment: z.string().optional(), // PaymentStatus or 'all'
  q: z.string().trim().optional(),
  sort: z.enum(ORDER_SORTS).default('newest'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export type ManageOrdersQuery = z.infer<typeof manageOrdersQuerySchema>;

export interface Paginated<T> {
  data: T[];
  meta: { page: number; limit: number; total: number; totalPages: number; hasNext: boolean };
}

/** Payload pushed over Socket.IO when status changes. */
export const orderUpdateSchema = z.object({
  orderId: z.string(),
  orderNumber: z.string(),
  tokenNumber: z.number().int(),
  status: z.enum(ORDER_STATUSES),
  estimatedMins: z.number().int(),
  updatedAt: z.string(),
});
export type OrderUpdate = z.infer<typeof orderUpdateSchema>;
