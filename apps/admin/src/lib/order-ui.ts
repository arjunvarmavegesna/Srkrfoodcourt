import { ORDER_STATUS_LABEL, type OrderStatus, type PaymentStatus } from '@srkr/shared';

type Variant = 'neutral' | 'primary' | 'success' | 'warning' | 'danger';

export const ORDER_STATUS_VARIANT: Record<OrderStatus, Variant> = {
  RECEIVED: 'neutral',
  ACCEPTED: 'primary',
  PREPARING: 'warning',
  READY: 'success',
  COLLECTED: 'neutral',
  CANCELLED: 'danger',
};

export const PAYMENT_VARIANT: Record<PaymentStatus, Variant> = {
  PENDING: 'warning',
  PAID: 'success',
  FAILED: 'danger',
  REFUNDED: 'neutral',
};

export { ORDER_STATUS_LABEL };
