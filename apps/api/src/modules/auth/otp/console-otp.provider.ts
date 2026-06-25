import { Logger } from '@nestjs/common';
import type { OtpProvider } from './otp-provider.interface';

/** Dev provider: prints the OTP to the server console. Never use in production. */
export class ConsoleOtpProvider implements OtpProvider {
  readonly channel = 'console';
  private readonly logger = new Logger('OTP');

  async send(phone: string, code: string): Promise<void> {
    this.logger.warn(`📲  OTP for +91${phone} → ${code}  (console provider — dev only)`);
  }
}
