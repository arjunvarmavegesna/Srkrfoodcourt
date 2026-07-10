import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma, User } from '@prisma/client';
import type {
  AuditEntry,
  CreateStaffInput,
  CustomerDetail,
  CustomerRow,
  StaffMember,
  UpdateStaffInput,
} from '@srkr/shared';
import { PrismaService } from '../../common/prisma/prisma.service';
import { paginate, type Paginated } from '../../common/dto/paginated';

const staff = (u: User): StaffMember => ({
  id: u.id,
  phone: u.phone,
  name: u.name,
  role: u.role,
  isBlocked: u.isBlocked,
  createdAt: u.createdAt.toISOString(),
});

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  findByPhone(phone: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { phone } });
  }

  async findById(id: string): Promise<User> {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  /** Find or create a customer by phone (account auto-created on first login). */
  async upsertByPhone(phone: string): Promise<User> {
    return this.prisma.user.upsert({
      where: { phone },
      update: {},
      create: { phone, role: 'CUSTOMER' },
    });
  }

  async updateName(id: string, name: string): Promise<User> {
    return this.prisma.user.update({ where: { id }, data: { name } });
  }

  // ──────────── staff management (super admin) ────────────

  async listStaff(): Promise<StaffMember[]> {
    const rows = await this.prisma.user.findMany({
      where: { role: { not: 'CUSTOMER' } },
      orderBy: [{ role: 'asc' }, { createdAt: 'asc' }],
    });
    return rows.map(staff);
  }

  async createStaff(input: CreateStaffInput, actorId: string): Promise<StaffMember> {
    const user = await this.prisma.user.upsert({
      where: { phone: input.phone },
      update: { role: input.role, ...(input.name ? { name: input.name } : {}) },
      create: { phone: input.phone, role: input.role, name: input.name ?? null },
    });
    await this.audit(actorId, 'STAFF_ASSIGN', user.id, { phone: user.phone, role: input.role });
    return staff(user);
  }

  async updateStaff(id: string, input: UpdateStaffInput, actorId: string): Promise<StaffMember> {
    await this.findById(id);
    const user = await this.prisma.user.update({
      where: { id },
      data: {
        ...(input.role ? { role: input.role } : {}),
        ...(input.isBlocked !== undefined ? { isBlocked: input.isBlocked } : {}),
      },
    });
    const action =
      input.isBlocked !== undefined
        ? input.isBlocked
          ? 'STAFF_DEACTIVATE'
          : 'STAFF_ACTIVATE'
        : 'STAFF_ROLE_CHANGE';
    await this.audit(actorId, action, id, { role: user.role });
    return staff(user);
  }

  // ──────────── customers ────────────

  async listCustomers(q: string | undefined, page: number, limit: number): Promise<Paginated<CustomerRow>> {
    const where: Prisma.UserWhereInput = { role: 'CUSTOMER' };
    if (q) {
      where.OR = [{ phone: { contains: q } }, { name: { contains: q, mode: 'insensitive' } }];
    }
    const [rows, total] = await Promise.all([
      this.prisma.user.findMany({ where, orderBy: { createdAt: 'desc' }, skip: (page - 1) * limit, take: limit }),
      this.prisma.user.count({ where }),
    ]);
    const ids = rows.map((r) => r.id);
    const stats = ids.length
      ? await this.prisma.order.groupBy({
          by: ['userId'],
          where: { userId: { in: ids }, payment: { is: { status: 'PAID' } } },
          _sum: { total: true },
          _count: { _all: true },
        })
      : [];
    const byUser = new Map(stats.map((s) => [s.userId, { spend: s._sum.total ?? 0, orders: s._count._all }]));
    const data: CustomerRow[] = rows.map((u) => ({
      id: u.id,
      phone: u.phone,
      name: u.name,
      isBlocked: u.isBlocked,
      createdAt: u.createdAt.toISOString(),
      orders: byUser.get(u.id)?.orders ?? 0,
      spend: byUser.get(u.id)?.spend ?? 0,
    }));
    return paginate(data, total, page, limit);
  }

  async getCustomer(id: string): Promise<CustomerDetail> {
    const user = await this.findById(id);
    const orders = await this.prisma.order.findMany({
      where: { userId: id },
      include: { items: true, payment: true },
      orderBy: { createdAt: 'desc' },
    });
    const paid = orders.filter((o) => o.payment?.status === 'PAID');
    const spend = paid.reduce((s, o) => s + o.total, 0);

    const byName = new Map<string, number>();
    for (const o of paid) for (const it of o.items) byName.set(it.name, (byName.get(it.name) ?? 0) + it.quantity);
    const favourites = [...byName.entries()]
      .map(([name, quantity]) => ({ name, quantity }))
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5);

    return {
      id: user.id,
      phone: user.phone,
      name: user.name,
      isBlocked: user.isBlocked,
      createdAt: user.createdAt.toISOString(),
      orders: orders.length,
      spend,
      favourites,
      history: orders.slice(0, 10).map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        tokenNumber: o.tokenNumber,
        total: o.total,
        status: o.status,
        createdAt: o.createdAt.toISOString(),
      })),
    };
  }

  async setCustomerBlocked(id: string, blocked: boolean, actorId: string) {
    await this.findById(id);
    const u = await this.prisma.user.update({ where: { id }, data: { isBlocked: blocked } });
    await this.audit(actorId, blocked ? 'CUSTOMER_BLOCK' : 'CUSTOMER_UNBLOCK', id, {});
    return { ok: true, isBlocked: u.isBlocked };
  }

  // ──────────── activity log ────────────

  async recentActivity(limit = 40): Promise<AuditEntry[]> {
    const rows = await this.prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: { actor: true },
    });
    return rows.map((a) => ({
      id: a.id,
      action: a.action,
      entity: a.entity,
      entityId: a.entityId,
      actorName: a.actor?.name ?? a.actor?.phone ?? null,
      metadata: a.metadata,
      createdAt: a.createdAt.toISOString(),
    }));
  }

  private async audit(actorId: string, action: string, entityId: string, metadata: Prisma.InputJsonValue) {
    await this.prisma.auditLog.create({ data: { actorId, action, entity: 'User', entityId, metadata } });
  }
}
