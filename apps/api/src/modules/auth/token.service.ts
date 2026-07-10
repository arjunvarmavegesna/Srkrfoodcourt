import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomBytes } from 'node:crypto';
import type { User } from '@prisma/client';
import { APP_CONFIG } from '../../config/config.module';
import type { AppConfig } from '../../config/configuration';
import { PrismaService } from '../../common/prisma/prisma.service';
import type { JwtPayload } from '../../common/auth/jwt-payload';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

interface IssueContext {
  userAgent?: string;
  ip?: string;
}

@Injectable()
export class TokenService {
  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  /** Issue a fresh access + refresh pair and persist the refresh token hash. */
  async issue(user: Pick<User, 'id' | 'phone' | 'role'>, ctx: IssueContext = {}): Promise<TokenPair> {
    const accessToken = await this.signAccess(user);
    const refreshToken = await this.createRefresh(user.id, ctx);
    return { accessToken, refreshToken };
  }

  /** Rotate: validate the presented refresh token, revoke it, issue a new pair. */
  async rotate(presented: string, ctx: IssueContext = {}): Promise<TokenPair> {
    const tokenHash = this.hashToken(presented);
    const existing = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!existing || existing.revokedAt || existing.expiresAt < new Date()) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
    if (existing.user.isBlocked) throw new UnauthorizedException('Account is blocked');

    const next = await this.createRefresh(existing.userId, ctx);
    await this.prisma.refreshToken.update({
      where: { id: existing.id },
      data: { revokedAt: new Date() },
    });

    const accessToken = await this.signAccess(existing.user);
    return { accessToken, refreshToken: next };
  }

  /** Revoke a single refresh token (logout). */
  async revoke(presented: string): Promise<void> {
    const tokenHash = this.hashToken(presented);
    await this.prisma.refreshToken
      .update({ where: { tokenHash }, data: { revokedAt: new Date() } })
      .catch(() => undefined);
  }

  /** Active (unrevoked, unexpired) sessions for a user. */
  async listSessions(userId: string) {
    const rows = await this.prisma.refreshToken.findMany({
      where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map((r) => ({
      id: r.id,
      userAgent: r.userAgent,
      ip: r.ip,
      current: false,
      createdAt: r.createdAt.toISOString(),
    }));
  }

  /** Sign out everywhere — revoke all of a user's active sessions. */
  async revokeAll(userId: string): Promise<{ revoked: number }> {
    const res = await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { revoked: res.count };
  }

  private async signAccess(user: Pick<User, 'id' | 'phone' | 'role'>): Promise<string> {
    const payload: JwtPayload = { sub: user.id, phone: user.phone, role: user.role };
    return this.jwt.signAsync(payload, {
      secret: this.config.jwt.accessSecret,
      expiresIn: this.config.jwt.accessTtl,
    });
  }

  private async createRefresh(userId: string, ctx: IssueContext): Promise<string> {
    const raw = randomBytes(48).toString('base64url');
    const expiresAt = new Date(Date.now() + this.config.jwt.refreshTtl * 1000);
    await this.prisma.refreshToken.create({
      data: {
        userId,
        tokenHash: this.hashToken(raw),
        userAgent: ctx.userAgent?.slice(0, 255),
        ip: ctx.ip,
        expiresAt,
      },
    });
    return raw;
  }

  private hashToken(raw: string): string {
    return createHash('sha256').update(raw).digest('hex');
  }
}
