import { Logger } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import { WS_EVENTS, type OrderUpdate, type PaymentFailedEvent } from '@srkr/shared';

const orderRoom = (orderId: string) => `order:${orderId}`;
const KITCHEN_ROOM = 'kitchen';

/**
 * Pushes live order status to students (per-order room) and the kitchen feed.
 * CORS is enforced at the adapter level in main.ts.
 */
@WebSocketGateway({ cors: true })
export class OrdersGateway implements OnGatewayConnection {
  @WebSocketServer() server!: Server;
  private readonly logger = new Logger('WS');

  handleConnection(client: Socket): void {
    this.logger.debug(`socket connected: ${client.id}`);
  }

  @SubscribeMessage(WS_EVENTS.JOIN_ORDER)
  joinOrder(@ConnectedSocket() client: Socket, @MessageBody() orderId: string): { ok: boolean } {
    if (typeof orderId === 'string' && orderId.length > 0) {
      client.join(orderRoom(orderId));
    }
    return { ok: true };
  }

  @SubscribeMessage(WS_EVENTS.JOIN_KITCHEN)
  joinKitchen(@ConnectedSocket() client: Socket): { ok: boolean } {
    client.join(KITCHEN_ROOM);
    return { ok: true };
  }

  /** Called by OrdersService when a status changes. */
  emitOrderUpdate(update: OrderUpdate): void {
    this.server.to(orderRoom(update.orderId)).emit(WS_EVENTS.ORDER_UPDATED, update);
    this.server.to(KITCHEN_ROOM).emit(WS_EVENTS.ORDER_UPDATED, update);
  }

  /** Called when a new (paid) order should appear on the kitchen display. */
  emitOrderCreated(update: OrderUpdate): void {
    this.server.to(KITCHEN_ROOM).emit(WS_EVENTS.ORDER_CREATED, update);
  }

  /** Alert staff that a payment failed. */
  emitPaymentFailed(payload: PaymentFailedEvent): void {
    this.server.to(KITCHEN_ROOM).emit(WS_EVENTS.PAYMENT_FAILED, payload);
  }
}
