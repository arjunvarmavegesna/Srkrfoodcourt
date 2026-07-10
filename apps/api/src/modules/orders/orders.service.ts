import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomInt } from 'node:crypto';
import type { OrderStatus, Prisma } from '@prisma/client';
import {
  PICKUP_LOCK_SECONDS,
  PICKUP_MAX_ATTEMPTS,
  PICKUP_OTP_LENGTH,
  type CreateOrderInput,
} from '@srkr/shared';
import { PrismaService } from '../../common/prisma/prisma.service';
import { CacheService } from '../../common/cache/cache.service';
import { OrdersGateway } from '../../realtime/orders.gateway';
import { computeDiscount, computeTotals } from './pricing';
import { serializeOrder, toOrderUpdate } from './orders.serializer';

/** Allowed forward transitions for the kitchen/staff flow. */
const TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  RECEIVED: ['ACCEPTED', 'CANCELLED'],
  ACCEPTED: ['PREPARING', 'CANCELLED'],
  PREPARING: ['READY', 'CANCELLED'],
  READY: ['COLLECTED'],
  COLLECTED: [],
  CANCELLED: [],
};

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gateway: OrdersGateway,
    private readonly cache: CacheService,
  ) {}

  async create(userId: string, dto: CreateOrderInput) {
    const productIds = [...new Set(dto.items.map((i) => i.productId))];
    const products = await this.prisma.product.findMany({ where: { id: { in: productIds } } });
    const byId = new Map(products.map((p) => [p.id, p]));

    // validate availability + build snapshot line items
    const items = dto.items.map((line) => {
      const product = byId.get(line.productId);
      if (!product) throw new BadRequestException(`Product ${line.productId} not found`);
      if (!product.isAvailable) throw new BadRequestException(`${product.name} is unavailable`);
      return {
        productId: product.id,
        name: product.name,
        imageUrl: product.imageUrl,
        unitPrice: product.price,
        quantity: line.quantity,
        note: line.note ?? null,
      };
    });

    const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);

    // coupon (optional)
    const coupon = dto.couponCode
      ? await this.prisma.coupon.findUnique({ where: { code: dto.couponCode } })
      : null;
    if (dto.couponCode && !coupon) throw new BadRequestException('Invalid coupon code');
    const discount = computeDiscount(coupon, subtotal);
    const { gst, total } = computeTotals(subtotal, discount);

    const estimatedMins = Math.max(10, ...items.map((i) => byId.get(i.productId)!.prepTimeMins)) + 5;

    const order = await this.prisma.$transaction(async (tx) => {
      const tokenNumber = await this.nextToken(tx);
      return tx.order.create({
        data: {
          orderNumber: this.orderNumber(tokenNumber),
          tokenNumber,
          pickupOtp: this.generatePickupOtp(),
          status: 'RECEIVED',
          customerName: dto.customerName,
          subtotal,
          gst,
          discount,
          total,
          estimatedMins,
          userId,
          couponId: coupon?.id,
          items: { create: items },
          payment: { create: { amount: total, currency: 'INR', status: 'PENDING' } },
        },
        include: { items: true, payment: true },
      });
    });

    return serializeOrder(order, { includePickupOtp: true });
  }

  /** Live kitchen queue — paid orders still in an active state, oldest first (FIFO). */
  async kitchenQueue() {
    const orders = await this.prisma.order.findMany({
      where: {
        status: { in: ['RECEIVED', 'ACCEPTED', 'PREPARING', 'READY'] },
        payment: { is: { status: 'PAID' } },
      },
      orderBy: { createdAt: 'asc' },
      include: { items: true, payment: true },
    });
    return orders.map((o) => serializeOrder(o));
  }

  async listForUser(userId: string) {
    const orders = await this.prisma.order.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: { items: true, payment: true },
    });
    return orders.map((o) => serializeOrder(o, { includePickupOtp: true }));
  }

  async getForUser(userId: string, orderId: string) {
    const order = await this.loadFull(orderId);
    if (order.userId !== userId) throw new ForbiddenException('Not your order');
    return serializeOrder(order, { includePickupOtp: true });
  }

  /** Admin orders table — filter / search / sort / paginate. Never leaks pickupOtp. */
  async listForAdmin(query: {
    status?: string;
    payment?: string;
    q?: string;
    sort?: string;
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(100, Math.max(1, query.limit ?? 20));

    const where: Prisma.OrderWhereInput = {};
    if (query.status && query.status !== 'all') where.status = query.status as OrderStatus;
    if (query.payment && query.payment !== 'all') {
      where.payment = { is: { status: query.payment as Prisma.PaymentWhereInput['status'] } };
    }
    if (query.q) {
      const q = query.q.trim();
      const or: Prisma.OrderWhereInput[] = [
        { orderNumber: { contains: q, mode: 'insensitive' } },
        { customerName: { contains: q, mode: 'insensitive' } },
      ];
      if (/^\d+$/.test(q)) or.push({ tokenNumber: Number(q) });
      where.OR = or;
    }

    const orderBy: Prisma.OrderOrderByWithRelationInput =
      query.sort === 'oldest'
        ? { createdAt: 'asc' }
        : query.sort === 'amount_high'
          ? { total: 'desc' }
          : query.sort === 'amount_low'
            ? { total: 'asc' }
            : { createdAt: 'desc' };

    const [total, rows] = await this.prisma.$transaction([
      this.prisma.order.count({ where }),
      this.prisma.order.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
        include: { items: true, payment: true },
      }),
    ]);

    const totalPages = Math.max(1, Math.ceil(total / limit));
    return {
      data: rows.map((o) => serializeOrder(o)),
      meta: { page, limit, total, totalPages, hasNext: page < totalPages },
    };
  }

  /** Admin single-order view (staff can see any order; no pickupOtp). */
  async getForAdmin(orderId: string) {
    const order = await this.loadFull(orderId);
    return serializeOrder(order);
  }

  /** Billing-clerk pickup queue — orders that are READY and paid (no OTP leaked). */
  async readyForPickup() {
    const orders = await this.prisma.order.findMany({
      where: { status: 'READY', payment: { is: { status: 'PAID' } } },
      orderBy: { readyAt: 'asc' },
      include: { items: true, payment: true },
    });
    return orders.map((o) => serializeOrder(o));
  }

  /**
   * Verify a pickup code entered by a billing clerk. Does NOT complete the order —
   * the clerk confirms the details, then advances it to COLLECTED separately.
   * Locks the clerk out after too many failed attempts, and audit-logs every try.
   */
  async verifyPickup(clerkId: string, otp: string) {
    const lockKey = `pickup:lock:${clerkId}`;
    const failKey = `pickup:fail:${clerkId}`;

    if (await this.cache.get(lockKey)) {
      throw new HttpException(
        `Too many incorrect attempts. Try again in ${PICKUP_LOCK_SECONDS / 60} minutes.`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const order = await this.prisma.order.findFirst({
      where: { pickupOtp: otp, status: 'READY', payment: { is: { status: 'PAID' } } },
      include: { items: true, payment: true },
    });

    if (!order) {
      const fails = await this.cache.incrWithTtl(failKey, PICKUP_LOCK_SECONDS);
      const remaining = Math.max(0, PICKUP_MAX_ATTEMPTS - fails);
      if (fails >= PICKUP_MAX_ATTEMPTS) {
        await this.cache.set(lockKey, '1', PICKUP_LOCK_SECONDS);
        await this.cache.del(failKey);
      }
      await this.audit(clerkId, 'PICKUP_VERIFY_FAIL', 'Order', null, { otpLen: otp.length, fails });
      throw new HttpException(
        remaining > 0
          ? `Invalid pickup code. ${remaining} attempt${remaining === 1 ? '' : 's'} left.`
          : `Too many incorrect attempts. Locked for ${PICKUP_LOCK_SECONDS / 60} minutes.`,
        HttpStatus.BAD_REQUEST,
      );
    }

    await this.cache.del(failKey);
    await this.audit(clerkId, 'PICKUP_VERIFY_SUCCESS', 'Order', order.id, {
      tokenNumber: order.tokenNumber,
    });
    return serializeOrder(order);
  }

  /** Called by the payments module once a payment is verified. */
  async onPaymentSuccess(orderId: string) {
    const order = await this.loadFull(orderId);
    this.gateway.emitOrderCreated(toOrderUpdate(order));
    return order;
  }

  /** Staff transition with validation + timestamps + live broadcast. */
  async advanceStatus(orderId: string, next: OrderStatus) {
    const order = await this.loadFull(orderId);
    const allowed = TRANSITIONS[order.status];
    if (!allowed.includes(next)) {
      throw new BadRequestException(`Cannot move order from ${order.status} to ${next}`);
    }

    const data: Prisma.OrderUpdateInput = { status: next };
    if (next === 'ACCEPTED') data.acceptedAt = new Date();
    if (next === 'PREPARING') data.preparingAt = new Date();
    if (next === 'READY') data.readyAt = new Date();
    if (next === 'COLLECTED') data.collectedAt = new Date();
    if (next === 'CANCELLED') data.cancelledAt = new Date();

    const updated = await this.prisma.order.update({
      where: { id: orderId },
      data,
      include: { items: true, payment: true },
    });

    this.gateway.emitOrderUpdate(toOrderUpdate(updated));
    return serializeOrder(updated);
  }

  private async loadFull(orderId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true, payment: true },
    });
    if (!order) throw new NotFoundException('Order not found');
    return order;
  }

  /** Daily resetting token counter (1-based). */
  private async nextToken(tx: Prisma.TransactionClient): Promise<number> {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const count = await tx.order.count({ where: { createdAt: { gte: start } } });
    return count + 1;
  }

  private generatePickupOtp(): string {
    const max = 10 ** PICKUP_OTP_LENGTH;
    return String(randomInt(0, max)).padStart(PICKUP_OTP_LENGTH, '0');
  }

  private async audit(
    actorId: string,
    action: string,
    entity: string,
    entityId: string | null,
    metadata?: Prisma.InputJsonValue,
  ): Promise<void> {
    await this.prisma.auditLog.create({
      data: { actorId, action, entity, entityId, metadata },
    });
  }

  private orderNumber(token: number): string {
    const d = new Date();
    const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(
      d.getDate(),
    ).padStart(2, '0')}`;
    return `SRKR-${ymd}-${String(token).padStart(3, '0')}`;
  }
}
