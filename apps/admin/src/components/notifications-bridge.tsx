'use client';

import { useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { WS_EVENTS, type Order, type OrderUpdate, type PaymentFailedEvent, type Role } from '@srkr/shared';
import { getSocket } from '@/lib/socket';
import { browserNotify } from '@/lib/notify';
import { playNewOrderChime } from '@/lib/kitchen-sound';
import { useKitchenQueue } from '@/lib/queries';
import { useNotifications } from '@/store/notifications';

const has = (role: Role, ...roles: Role[]) => roles.includes(role);

/** Headless: turns live events into staff notifications (in-app + browser + sound). */
export function NotificationsBridge({ role }: { role: Role }) {
  const push = useNotifications((s) => s.push);
  const { data: queue } = useKitchenQueue({ refetchInterval: 20_000 });
  const delayed = useRef<Set<string>>(new Set());

  // live socket events
  useEffect(() => {
    const socket = getSocket();
    const join = () => socket.emit(WS_EVENTS.JOIN_KITCHEN);
    if (socket.connected) join();
    socket.on('connect', join);

    const onCreated = (u: OrderUpdate) => {
      if (!has(role, 'KITCHEN_STAFF', 'ADMIN', 'SUPER_ADMIN')) return;
      push({ kind: 'new', title: 'New order', body: `Token #${u.tokenNumber} just came in` });
      playNewOrderChime();
      browserNotify('🔔 New order', `Token #${u.tokenNumber} · ${u.orderNumber}`);
      toast.success(`New order · Token #${u.tokenNumber}`);
    };
    const onUpdated = (u: OrderUpdate) => {
      if (u.status !== 'READY') return;
      if (!has(role, 'CASHIER', 'ADMIN', 'SUPER_ADMIN')) return;
      push({ kind: 'ready', title: 'Order ready', body: `Token #${u.tokenNumber} is ready for pickup` });
      browserNotify('✅ Order ready', `Token #${u.tokenNumber} ready for pickup`);
    };
    const onFailed = (p: PaymentFailedEvent) => {
      if (!has(role, 'ADMIN', 'SUPER_ADMIN')) return;
      push({ kind: 'failed', title: 'Payment failed', body: `${p.orderNumber} · ${p.reason}` });
      browserNotify('⚠️ Payment failed', `${p.orderNumber} · ${p.reason}`);
      toast.error(`Payment failed · ${p.orderNumber}`);
    };

    socket.on(WS_EVENTS.ORDER_CREATED, onCreated);
    socket.on(WS_EVENTS.ORDER_UPDATED, onUpdated);
    socket.on(WS_EVENTS.PAYMENT_FAILED, onFailed);
    return () => {
      socket.off('connect', join);
      socket.off(WS_EVENTS.ORDER_CREATED, onCreated);
      socket.off(WS_EVENTS.ORDER_UPDATED, onUpdated);
      socket.off(WS_EVENTS.PAYMENT_FAILED, onFailed);
    };
  }, [role, push]);

  // kitchen delays — an accepted/preparing order past its ETA
  useEffect(() => {
    if (!queue || !has(role, 'KITCHEN_STAFF', 'ADMIN', 'SUPER_ADMIN')) return;
    for (const o of queue as Order[]) {
      if (o.status !== 'ACCEPTED' && o.status !== 'PREPARING') continue;
      const mins = Math.floor((Date.now() - new Date(o.createdAt).getTime()) / 60000);
      if (mins > o.estimatedMins && !delayed.current.has(o.id)) {
        delayed.current.add(o.id);
        push({ kind: 'delay', title: 'Kitchen delay', body: `Token #${o.tokenNumber} is running late (${mins}m)` });
        browserNotify('⏰ Kitchen delay', `Token #${o.tokenNumber} is ${mins}m in — past its ${o.estimatedMins}m ETA`);
      }
    }
  }, [queue, role, push]);

  return null;
}
