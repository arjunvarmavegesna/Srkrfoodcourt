import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { OrderStatus, Prisma } from '@prisma/client';
import type { CreateOrderInput } from '@srkr/shared';
import { PrismaService } from '../../common/prisma/prisma.service';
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

    return serializeOrder(order);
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
    return orders.map(serializeOrder);
  }

  async listForUser(userId: string) {
    const orders = await this.prisma.order.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: { items: true, payment: true },
    });
    return orders.map(serializeOrder);
  }

  async getForUser(userId: string, orderId: string) {
    const order = await this.loadFull(orderId);
    if (order.userId !== userId) throw new ForbiddenException('Not your order');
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

  private orderNumber(token: number): string {
    const d = new Date();
    const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(
      d.getDate(),
    ).padStart(2, '0')}`;
    return `SRKR-${ymd}-${String(token).padStart(3, '0')}`;
  }
}
