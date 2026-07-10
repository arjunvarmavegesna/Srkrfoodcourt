import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { Coupon } from '@prisma/client';
import type { CreateCouponInput, UpdateCouponInput } from '@srkr/shared';
import { PrismaService } from '../../common/prisma/prisma.service';

function serialize(c: Coupon) {
  return {
    id: c.id,
    code: c.code,
    type: c.type,
    value: c.value,
    maxDiscount: c.maxDiscount,
    minOrder: c.minOrder,
    usageLimit: c.usageLimit,
    usedCount: c.usedCount,
    isActive: c.isActive,
    expiresAt: c.expiresAt?.toISOString() ?? null,
  };
}

@Injectable()
export class CouponsService {
  constructor(private readonly prisma: PrismaService) {}

  async list() {
    const rows = await this.prisma.coupon.findMany({ orderBy: { createdAt: 'desc' } });
    return rows.map(serialize);
  }

  async create(input: CreateCouponInput) {
    const code = input.code.trim().toUpperCase();
    if (await this.prisma.coupon.findUnique({ where: { code } })) {
      throw new BadRequestException('A coupon with this code already exists');
    }
    if (input.type === 'PERCENT' && input.value > 100) {
      throw new BadRequestException('Percent value cannot exceed 100');
    }
    const c = await this.prisma.coupon.create({
      data: {
        code,
        type: input.type,
        value: input.value,
        maxDiscount: input.maxDiscount ?? null,
        minOrder: input.minOrder ?? 0,
        usageLimit: input.usageLimit ?? null,
        isActive: input.isActive ?? true,
        expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
      },
    });
    return serialize(c);
  }

  async update(id: string, input: UpdateCouponInput) {
    await this.mustFind(id);
    const c = await this.prisma.coupon.update({
      where: { id },
      data: {
        ...(input.code ? { code: input.code.trim().toUpperCase() } : {}),
        ...(input.type ? { type: input.type } : {}),
        ...(input.value !== undefined ? { value: input.value } : {}),
        ...(input.maxDiscount !== undefined ? { maxDiscount: input.maxDiscount } : {}),
        ...(input.minOrder !== undefined ? { minOrder: input.minOrder } : {}),
        ...(input.usageLimit !== undefined ? { usageLimit: input.usageLimit } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        ...(input.expiresAt !== undefined
          ? { expiresAt: input.expiresAt ? new Date(input.expiresAt) : null }
          : {}),
      },
    });
    return serialize(c);
  }

  async remove(id: string) {
    await this.mustFind(id);
    await this.prisma.coupon.delete({ where: { id } });
    return { ok: true };
  }

  private async mustFind(id: string) {
    const c = await this.prisma.coupon.findUnique({ where: { id } });
    if (!c) throw new NotFoundException('Coupon not found');
    return c;
  }
}
