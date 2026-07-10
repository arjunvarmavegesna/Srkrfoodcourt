import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';
import { createHash, randomInt } from 'node:crypto';

const tooManyRequests = (msg: string) => new HttpException(msg, HttpStatus.TOO_MANY_REQUESTS);
import { APP_CONFIG } from '../../../config/config.module';
import type { AppConfig } from '../../../config/configuration';
import { CacheService } from '../../../common/cache/cache.service';
import { OTP_PROVIDER, type OtpProvider } from './otp-provider.interface';

interface OtpRecord {
  hash: string;
  attempts: number;
  expiresAt: number;
}

@Injectable()
export class OtpService {
  private readonly logger = new Logger(OtpService.name);
  private readonly MAX_VERIFY_ATTEMPTS = 5;
  private readonly MAX_SENDS_PER_WINDOW = 5;
  private readonly SEND_WINDOW_SECONDS = 3600; // 1h

  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    @Inject(OTP_PROVIDER) private readonly provider: OtpProvider,
    private readonly cache: CacheService,
  ) {}

  /** Generate + store + deliver an OTP. Returns the code in dev for convenience. */
  async request(phone: string): Promise<{ devCode?: string }> {
    // throttle sends per phone
    const sends = await this.cache.incrWithTtl(this.sendKey(phone), this.SEND_WINDOW_SECONDS);
    if (sends > this.MAX_SENDS_PER_WINDOW) {
      throw tooManyRequests('Too many OTP requests. Try again later.');
    }

    const code = this.generateCode();
    const record: OtpRecord = {
      hash: this.hash(phone, code),
      attempts: 0,
      expiresAt: Date.now() + this.config.otp.ttl * 1000,
    };
    await this.cache.set(this.otpKey(phone), JSON.stringify(record), this.config.otp.ttl);

    await this.provider.send(phone, code);
    this.logger.log(`OTP issued for +91${phone} via ${this.provider.channel}`);

    // Expose the code when not in prod, or when the temporary bypass flag is on.
    const expose = !this.config.isProd || this.config.otp.exposeCode;
    return expose ? { devCode: code } : {};
  }

  /** Verify a submitted code. Throws on mismatch / expiry / too many attempts. */
  async verify(phone: string, code: string): Promise<void> {
    const raw = await this.cache.get(this.otpKey(phone));
    if (!raw) throw new BadRequestException('OTP expired. Please request a new one.');

    const record = JSON.parse(raw) as OtpRecord;
    if (record.expiresAt < Date.now()) {
      await this.cache.del(this.otpKey(phone));
      throw new BadRequestException('OTP expired. Please request a new one.');
    }
    if (record.attempts >= this.MAX_VERIFY_ATTEMPTS) {
      await this.cache.del(this.otpKey(phone));
      throw tooManyRequests('Too many incorrect attempts. Request a new OTP.');
    }

    if (this.hash(phone, code) !== record.hash) {
      record.attempts += 1;
      await this.cache.set(
        this.otpKey(phone),
        JSON.stringify(record),
        Math.max(1, Math.ceil((record.expiresAt - Date.now()) / 1000)),
      );
      throw new BadRequestException('Incorrect OTP');
    }

    // success — single use
    await this.cache.del(this.otpKey(phone));
    await this.cache.del(this.sendKey(phone));
  }

  private generateCode(): string {
    const len = this.config.otp.length;
    const min = 10 ** (len - 1);
    const max = 10 ** len;
    return String(randomInt(min, max));
  }

  private hash(phone: string, code: string): string {
    return createHash('sha256').update(`${phone}:${code}`).digest('hex');
  }

  private otpKey(phone: string): string {
    return `otp:${phone}`;
  }
  private sendKey(phone: string): string {
    return `otp:sends:${phone}`;
  }
}
