import { Injectable } from '@nestjs/common';
import type { AuthResult } from '@srkr/shared';
import { PrismaService } from '../../common/prisma/prisma.service';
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
    private readonly prisma: PrismaService,
  ) {}

  async requestOtp(phone: string): Promise<{ message: string; devCode?: string }> {
    const { devCode } = await this.otp.request(phone);
    return { message: 'OTP sent', devCode };
  }

  /** Verify OTP, auto-provision the account if new, and return tokens. */
  async verifyOtp(phone: string, code: string, ctx: RequestContext): Promise<AuthResult> {
    try {
      await this.otp.verify(phone, code);
    } catch (e) {
      await this.audit(null, 'LOGIN_OTP_FAIL', { phone, ip: ctx.ip });
      throw e;
    }
    const user = await this.users.upsertByPhone(phone);
    const { accessToken, refreshToken } = await this.tokens.issue(user, ctx);
    await this.audit(user.id, 'LOGIN_OTP_SUCCESS', { phone, role: user.role });
    return { accessToken, refreshToken, user: serializeUser(user) };
  }

  listSessions(userId: string) {
    return this.tokens.listSessions(userId);
  }

  async revokeAllSessions(userId: string) {
    const res = await this.tokens.revokeAll(userId);
    await this.audit(userId, 'SESSIONS_REVOKE_ALL', { revoked: res.revoked });
    return res;
  }

  private async audit(actorId: string | null, action: string, metadata: Record<string, unknown>) {
    await this.prisma.auditLog
      .create({ data: { actorId, action, entity: 'Auth', metadata: metadata as never } })
      .catch(() => undefined);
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
