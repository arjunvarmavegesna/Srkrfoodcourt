import { z } from 'zod';

/** Validate process.env at boot — fail fast on misconfiguration. */
export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  API_PORT: z.coerce.number().default(4000),
  API_PREFIX: z.string().default('api'),
  CORS_ORIGINS: z.string().default('http://localhost:3000'),

  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().optional(),

  JWT_ACCESS_SECRET: z.string().min(16, 'JWT_ACCESS_SECRET must be set (>=16 chars)'),
  JWT_REFRESH_SECRET: z.string().min(16, 'JWT_REFRESH_SECRET must be set (>=16 chars)'),
  JWT_ACCESS_TTL: z.coerce.number().default(900),
  JWT_REFRESH_TTL: z.coerce.number().default(2_592_000),

  OTP_TTL_SECONDS: z.coerce.number().default(300),
  OTP_LENGTH: z.coerce.number().min(4).max(6).default(6),
  OTP_PROVIDER: z.enum(['console', 'whatsapp']).default('console'),
  // TEMPORARY: when 'true', the OTP is returned in the request response (shown on
  // the login screen) so users can sign in without WhatsApp delivery. Remove once
  // real WhatsApp OTP is wired.
  OTP_EXPOSE_CODE: z.string().optional(),
  THINKAI_WHATSAPP_API_URL: z.string().optional(),
  THINKAI_WHATSAPP_API_KEY: z.string().optional(),
  THINKAI_WHATSAPP_SENDER: z.string().default('SRKRFC'),

  RAZORPAY_KEY_ID: z.string().optional(),
  RAZORPAY_KEY_SECRET: z.string().optional(),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional(),
  // TEMPORARY: when 'true', payments auto-succeed (no real Razorpay charge).
  PAYMENTS_BYPASS: z.string().optional(),

  R2_PUBLIC_BASE_URL: z.string().optional(),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>): Env {
  const parsed = envSchema.safeParse(config);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `  • ${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`❌ Invalid environment variables:\n${issues}`);
  }
  return parsed.data;
}
