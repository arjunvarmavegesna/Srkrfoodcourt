import { InternalServerErrorException, Logger } from '@nestjs/common';
import type { AppConfig } from '../../../config/configuration';
import type { OtpProvider } from './otp-provider.interface';

/**
 * Delivers OTP over WhatsApp via the ThinkAiSolutions gateway.
 * Expects a JSON HTTP endpoint:  POST { to, sender, message } with Bearer auth.
 */
export class WhatsappOtpProvider implements OtpProvider {
  readonly channel = 'whatsapp';
  private readonly logger = new Logger('OTP');

  constructor(private readonly config: AppConfig['otp']['whatsapp'], private readonly ttlMins: number) {}

  async send(phone: string, code: string): Promise<void> {
    const { url, apiKey, sender } = this.config;
    if (!url || !apiKey) {
      throw new InternalServerErrorException('WhatsApp OTP gateway is not configured');
    }

    const message =
      `*SRKR Food Court*\nYour verification code is *${code}*.\n` +
      `It expires in ${this.ttlMins} minutes. Do not share it with anyone.`;

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ to: `91${phone}`, sender, message, type: 'otp' }),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      this.logger.error(`WhatsApp gateway responded ${res.status}: ${text}`);
      throw new InternalServerErrorException('Failed to send OTP via WhatsApp');
    }
  }
}
