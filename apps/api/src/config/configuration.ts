import type { Env } from './env.validation';

/**
 * Typed accessor for config values. Used as `config.get('jwt.accessSecret', { infer: true })`
 * is verbose, so we expose a small typed namespace instead.
 */
export const configuration = (env: NodeJS.ProcessEnv = process.env) => {
  const e = env as unknown as Env;
  return {
    nodeEnv: e.NODE_ENV,
    isProd: e.NODE_ENV === 'production',
    port: Number(e.API_PORT),
    apiPrefix: e.API_PREFIX,
    corsOrigins: String(e.CORS_ORIGINS)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    redisUrl: e.REDIS_URL,
    jwt: {
      accessSecret: e.JWT_ACCESS_SECRET,
      refreshSecret: e.JWT_REFRESH_SECRET,
      accessTtl: Number(e.JWT_ACCESS_TTL),
      refreshTtl: Number(e.JWT_REFRESH_TTL),
    },
    otp: {
      ttl: Number(e.OTP_TTL_SECONDS),
      length: Number(e.OTP_LENGTH),
      provider: e.OTP_PROVIDER,
      exposeCode: String(e.OTP_EXPOSE_CODE) === 'true',
      whatsapp: {
        url: e.THINKAI_WHATSAPP_API_URL,
        apiKey: e.THINKAI_WHATSAPP_API_KEY,
        sender: e.THINKAI_WHATSAPP_SENDER,
      },
    },
    razorpay: {
      keyId: e.RAZORPAY_KEY_ID,
      keySecret: e.RAZORPAY_KEY_SECRET,
      webhookSecret: e.RAZORPAY_WEBHOOK_SECRET,
      bypass: String(e.PAYMENTS_BYPASS) === 'true',
    },
  };
};

export type AppConfig = ReturnType<typeof configuration>;
