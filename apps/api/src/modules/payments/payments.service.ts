import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { RazorpayOrder, VerifyPaymentInput } from '@srkr/shared';
import { PrismaService } from '../../common/prisma/prisma.service';
import { OrdersService } from '../orders/orders.service';
import { OrdersGateway } from '../../realtime/orders.gateway';
import { RazorpayService } from './razorpay.service';

@Injectable()
export class PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly razorpay: RazorpayService,
    private readonly orders: OrdersService,
    private readonly gateway: OrdersGateway,
  ) {}

  /** Step 1 — create a Razorpay order for an existing (pending) app order. */
  async createPayment(userId: string, orderId: string): Promise<RazorpayOrder> {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { payment: true },
    });
    if (!order) throw new NotFoundException('Order not found');
    if (order.userId !== userId) throw new ForbiddenException('Not your order');
    if (!order.payment) throw new BadRequestException('Order has no payment record');
    if (order.payment.status === 'PAID') throw new BadRequestException('Order already paid');

    const razorpayOrderId = await this.razorpay.createOrder(order.total, order.orderNumber);
    await this.prisma.payment.update({
      where: { orderId },
      data: { razorpayOrderId },
    });

    return {
      razorpayOrderId,
      razorpayKeyId: this.razorpay.keyId,
      amount: order.total,
      currency: 'INR',
      orderId: order.id,
      orderNumber: order.orderNumber,
    };
  }

  /** Step 2 — verify signature, mark paid, push the order to the kitchen feed. */
  async verifyPayment(userId: string, dto: VerifyPaymentInput) {
    const order = await this.prisma.order.findUnique({
      where: { id: dto.orderId },
      include: { payment: true },
    });
    if (!order || !order.payment) throw new NotFoundException('Order not found');
    if (order.userId !== userId) throw new ForbiddenException('Not your order');
    if (order.payment.status === 'PAID') return { status: 'PAID' as const, orderId: order.id };

    const ok = this.razorpay.verifySignature(
      dto.razorpayOrderId,
      dto.razorpayPaymentId,
      dto.razorpaySignature,
    );
    if (!ok) {
      await this.prisma.payment.update({
        where: { orderId: order.id },
        data: { status: 'FAILED', failureReason: 'Signature verification failed' },
      });
      this.gateway.emitPaymentFailed({
        orderId: order.id,
        orderNumber: order.orderNumber,
        reason: 'Signature verification failed',
      });
      throw new BadRequestException('Payment verification failed');
    }

    await this.prisma.payment.update({
      where: { orderId: order.id },
      data: {
        status: 'PAID',
        razorpayPaymentId: dto.razorpayPaymentId,
        razorpaySignature: dto.razorpaySignature,
      },
    });

    await this.orders.onPaymentSuccess(order.id);
    return { status: 'PAID' as const, orderId: order.id };
  }
}
