import { z } from 'zod';
import { PHONE_REGEX } from '../constants';

/** Normalize to a bare 10-digit number (strip +91). */
export const phoneSchema = z
  .string()
  .trim()
  .regex(PHONE_REGEX, 'Enter a valid 10-digit mobile number')
  .transform((v) => v.replace(/^\+91/, ''));

export const requestOtpSchema = z.object({
  phone: phoneSchema,
});

export const verifyOtpSchema = z.object({
  phone: phoneSchema,
  code: z
    .string()
    .trim()
    .regex(/^\d{4,6}$/, 'Enter the OTP'),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(10),
});

export type RequestOtpInput = z.infer<typeof requestOtpSchema>;
export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;
export type RefreshInput = z.infer<typeof refreshSchema>;
