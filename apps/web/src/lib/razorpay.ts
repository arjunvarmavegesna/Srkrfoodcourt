'use client';

import type { RazorpayOrder } from '@srkr/shared';

interface RazorpayHandlerResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

function loadScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

/** Open the Razorpay checkout and resolve with the verification payload. */
export async function openRazorpay(
  order: RazorpayOrder,
  prefill: { name: string; contact: string },
): Promise<RazorpayHandlerResponse> {
  const ok = await loadScript();
  if (!ok || !window.Razorpay) throw new Error('Could not load Razorpay');

  return new Promise((resolve, reject) => {
    const rzp = new window.Razorpay!({
      key: order.razorpayKeyId,
      amount: order.amount,
      currency: order.currency,
      name: 'SRKR Food Court',
      description: `Order ${order.orderNumber}`,
      order_id: order.razorpayOrderId,
      prefill: { name: prefill.name, contact: prefill.contact },
      theme: { color: '#f4511e' },
      handler: (res: RazorpayHandlerResponse) => resolve(res),
      modal: { ondismiss: () => reject(new Error('Payment cancelled')) },
    });
    rzp.open();
  });
}
