/**
 * Domain enums & constants shared by web + api.
 * Keep these in sync with prisma/schema.prisma enums.
 */

export const ROLES = ['SUPER_ADMIN', 'ADMIN', 'KITCHEN_STAFF', 'CASHIER', 'CUSTOMER'] as const;
export type Role = (typeof ROLES)[number];

export const FOOD_TYPES = ['VEG', 'NON_VEG', 'EGG'] as const;
export type FoodType = (typeof FOOD_TYPES)[number];

/** Order lifecycle — the live-tracking timeline. */
export const ORDER_STATUSES = [
  'RECEIVED',
  'ACCEPTED',
  'PREPARING',
  'READY',
  'COLLECTED',
  'CANCELLED',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** Ordered timeline steps shown to the student (excludes CANCELLED). */
export const ORDER_TIMELINE: Exclude<OrderStatus, 'CANCELLED'>[] = [
  'RECEIVED',
  'ACCEPTED',
  'PREPARING',
  'READY',
  'COLLECTED',
];

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  RECEIVED: 'Order Received',
  ACCEPTED: 'Accepted',
  PREPARING: 'Preparing',
  READY: 'Ready for Pickup',
  COLLECTED: 'Collected',
  CANCELLED: 'Cancelled',
};

export const PAYMENT_STATUSES = ['PENDING', 'PAID', 'FAILED', 'REFUNDED'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const PAYMENT_METHODS = ['UPI', 'CARD', 'NETBANKING', 'WALLET'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const COUPON_TYPES = ['PERCENT', 'FLAT'] as const;
export type CouponType = (typeof COUPON_TYPES)[number];

/** GST applied at checkout (5% on prepared food, India). */
export const GST_RATE = 0.05;

/** Pickup verification (student → billing clerk handoff). */
export const PICKUP_OTP_LENGTH = 4;
/** Failed pickup-verify attempts (per clerk) before the counter is locked. */
export const PICKUP_MAX_ATTEMPTS = 5;
/** Lockout window in seconds after too many failed attempts. */
export const PICKUP_LOCK_SECONDS = 120;

/** Socket.IO event names — single source of truth for web + api. */
export const WS_EVENTS = {
  /** client → server: subscribe to a single order room */
  JOIN_ORDER: 'order:join',
  /** client → server: subscribe to the kitchen feed (staff) */
  JOIN_KITCHEN: 'kitchen:join',
  /** server → client: an order's status changed */
  ORDER_UPDATED: 'order:updated',
  /** server → client (kitchen): a new order arrived */
  ORDER_CREATED: 'order:created',
  /** server → client (kitchen/admin): a payment failed */
  PAYMENT_FAILED: 'payment:failed',
} as const;

export interface PaymentFailedEvent {
  orderId: string;
  orderNumber: string;
  reason: string;
}

export interface SessionInfo {
  id: string;
  userAgent: string | null;
  ip: string | null;
  current: boolean;
  createdAt: string;
}

/** Indian mobile number, optionally +91 prefixed. */
export const PHONE_REGEX = /^(\+91)?[6-9]\d{9}$/;
