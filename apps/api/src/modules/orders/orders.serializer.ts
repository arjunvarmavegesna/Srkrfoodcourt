import type { Order, OrderItem, Payment } from '@prisma/client';
import type { Order as ApiOrder, OrderUpdate } from '@srkr/shared';

type FullOrder = Order & { items: OrderItem[]; payment?: Payment | null };

export function serializeOrder(o: FullOrder): ApiOrder {
  return {
    id: o.id,
    orderNumber: o.orderNumber,
    tokenNumber: o.tokenNumber,
    status: o.status,
    customerName: o.customerName,
    items: o.items.map((i) => ({
      id: i.id,
      productId: i.productId,
      name: i.name,
      imageUrl: i.imageUrl,
      unitPrice: i.unitPrice,
      quantity: i.quantity,
      note: i.note,
    })),
    subtotal: o.subtotal,
    gst: o.gst,
    discount: o.discount,
    total: o.total,
    paymentStatus: o.payment?.status ?? 'PENDING',
    estimatedMins: o.estimatedMins,
    createdAt: o.createdAt.toISOString(),
    acceptedAt: o.acceptedAt?.toISOString() ?? null,
    readyAt: o.readyAt?.toISOString() ?? null,
    collectedAt: o.collectedAt?.toISOString() ?? null,
  };
}

export function toOrderUpdate(o: Order): OrderUpdate {
  return {
    orderId: o.id,
    orderNumber: o.orderNumber,
    tokenNumber: o.tokenNumber,
    status: o.status,
    estimatedMins: o.estimatedMins,
    updatedAt: o.updatedAt.toISOString(),
  };
}
