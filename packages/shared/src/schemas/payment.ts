import { z } from 'zod';

/** Step 1: create a Razorpay order for an existing app order. */
export const createPaymentSchema = z.object({
  orderId: z.string(),
});
export type CreatePaymentInput = z.infer<typeof createPaymentSchema>;

/** Razorpay order handed back to the client checkout widget. */
export const razorpayOrderSchema = z.object({
  razorpayOrderId: z.string(),
  razorpayKeyId: z.string(),
  amount: z.number().int(),
  currency: z.string(),
  orderId: z.string(),
  orderNumber: z.string(),
});
export type RazorpayOrder = z.infer<typeof razorpayOrderSchema>;

/** Step 2: client returns the signature for server-side verification. */
export const verifyPaymentSchema = z.object({
  orderId: z.string(),
  razorpayOrderId: z.string(),
  razorpayPaymentId: z.string(),
  razorpaySignature: z.string(),
});
export type VerifyPaymentInput = z.infer<typeof verifyPaymentSchema>;
