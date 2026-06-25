import { Injectable } from '@nestjs/common';
import type { AuthResult } from '@srkr/shared';
import { UsersService } from '../users/users.service';
import { serializeUser } from '../users/users.serializer';
import { OtpService } from './otp/otp.service';
import { TokenService } from './token.service';

interface RequestContext {
  userAgent?: string;
  ip?: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly otp: OtpService,
    private readonly tokens: TokenService,
    private readonly users: UsersService,
  ) {}

  async requestOtp(phone: string): Promise<{ message: string; devCode?: string }> {
    const { devCode } = await this.otp.request(phone);
    return { message: 'OTP sent', devCode };
  }

  /** Verify OTP, auto-provision the account if new, and return tokens. */
  async verifyOtp(phone: string, code: string, ctx: RequestContext): Promise<AuthResult> {
    await this.otp.verify(phone, code);
    const user = await this.users.upsertByPhone(phone);
    const { accessToken, refreshToken } = await this.tokens.issue(user, ctx);
    return { accessToken, refreshToken, user: serializeUser(user) };
  }

  async refresh(refreshToken: string, ctx: RequestContext) {
    return this.tokens.rotate(refreshToken, ctx);
  }

  async logout(refreshToken: string): Promise<{ message: string }> {
    await this.tokens.revoke(refreshToken);
    return { message: 'Logged out' };
  }

  async me(userId: string) {
    const user = await this.users.findById(userId);
    return serializeUser(user);
  }
}
