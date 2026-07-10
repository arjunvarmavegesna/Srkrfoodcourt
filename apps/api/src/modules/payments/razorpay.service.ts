import { Inject, Injectable, Logger } from '@nestjs/common';
import { createHmac } from 'node:crypto';
import Razorpay from 'razorpay';
import { APP_CONFIG } from '../../config/config.module';
import type { AppConfig } from '../../config/configuration';

/**
 * Thin wrapper around the Razorpay SDK.
 * When keys are absent (local dev), runs in MOCK mode: it fabricates an order id
 * and treats any verification as successful so the full flow is testable offline.
 */
@Injectable()
export class RazorpayService {
  private readonly logger = new Logger(RazorpayService.name);
  private readonly client: Razorpay | null;
  readonly mock: boolean;

  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {
    const { keyId, keySecret, bypass } = config.razorpay;
    if (keyId && keySecret && !bypass) {
      this.client = new Razorpay({ key_id: keyId, key_secret: keySecret });
      this.mock = false;
    } else {
      this.client = null;
      this.mock = true;
      this.logger.warn(
        bypass
          ? 'PAYMENTS_BYPASS is on — payments auto-succeed (no real charge)'
          : 'Razorpay keys not set — running in MOCK payment mode (dev only)',
      );
    }
  }

  get keyId(): string {
    return this.config.razorpay.keyId ?? 'rzp_test_mock';
  }

  async createOrder(amount: number, receipt: string): Promise<string> {
    if (this.mock || !this.client) return `order_mock_${receipt}`;
    const order = await this.client.orders.create({ amount, currency: 'INR', receipt });
    return order.id;
  }

  /** HMAC-SHA256(orderId|paymentId) === signature. Always true in mock mode. */
  verifySignature(razorpayOrderId: string, razorpayPaymentId: string, signature: string): boolean {
    if (this.mock) return true;
    const expected = createHmac('sha256', this.config.razorpay.keySecret!)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');
    return expected === signature;
  }

  /** Verify a webhook payload signature. */
  verifyWebhook(rawBody: string, signature: string): boolean {
    const secret = this.config.razorpay.webhookSecret;
    if (!secret) return this.mock;
    const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
    return expected === signature;
  }
}
