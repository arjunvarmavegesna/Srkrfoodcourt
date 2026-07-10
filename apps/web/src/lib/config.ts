export const env = {
  apiUrl: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api',
  wsUrl: process.env.NEXT_PUBLIC_WS_URL ?? 'http://localhost:4000',
  razorpayKeyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ?? '',
  paymentsBypass: process.env.NEXT_PUBLIC_PAYMENTS_BYPASS === 'true',
};

/**
 * When no Razorpay key is configured — or the temporary bypass flag is on — the
 * app skips the Razorpay modal and uses the backend's mock payment flow.
 */
export const isMockPayments = !env.razorpayKeyId || env.paymentsBypass;
