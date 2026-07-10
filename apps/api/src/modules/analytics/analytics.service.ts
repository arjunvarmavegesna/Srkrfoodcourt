import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';

type Range = 'today' | 'week' | 'month';

function rangeStart(range: Range): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  if (range === 'week') d.setDate(d.getDate() - 6);
  else if (range === 'month') d.setDate(d.getDate() - 29);
  return d;
}

const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
const dayLabel = (d: Date) => d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  async dashboard(range: Range) {
    const start = rangeStart(range);

    const [orders, active] = await Promise.all([
      this.prisma.order.findMany({
        where: { createdAt: { gte: start } },
        include: { items: true, payment: true },
        orderBy: { createdAt: 'asc' },
      }),
      this.prisma.order.findMany({
        where: {
          status: { in: ['RECEIVED', 'ACCEPTED', 'PREPARING', 'READY'] },
          payment: { is: { status: 'PAID' } },
        },
        select: { status: true },
      }),
    ]);

    const paid = orders.filter((o) => o.payment?.status === 'PAID');
    const revenue = paid.reduce((s, o) => s + o.total, 0);

    // average order time (placed → collected), minutes
    const completed = orders.filter((o) => o.status === 'COLLECTED' && o.collectedAt);
    const avgOrderMins = completed.length
      ? Math.round(
          completed.reduce((s, o) => s + (o.collectedAt!.getTime() - o.createdAt.getTime()), 0) /
            completed.length /
            60000,
        )
      : 0;

    const live = {
      pending: active.filter((o) => o.status === 'RECEIVED' || o.status === 'ACCEPTED').length,
      preparing: active.filter((o) => o.status === 'PREPARING').length,
      ready: active.filter((o) => o.status === 'READY').length,
    };

    // revenue + orders series
    const series =
      range === 'today' ? this.hourlySeries(paid) : this.dailySeries(paid, start, range === 'week' ? 7 : 30);

    // peak hours (orders per hour-of-day, across range)
    const peak = Array.from({ length: 24 }, (_, h) => ({ hour: h, orders: 0 }));
    for (const o of orders) peak[o.createdAt.getHours()]!.orders += 1;

    // popular items
    const byName = new Map<string, { name: string; quantity: number; revenue: number }>();
    for (const o of paid) {
      for (const it of o.items) {
        const cur = byName.get(it.name) ?? { name: it.name, quantity: 0, revenue: 0 };
        cur.quantity += it.quantity;
        cur.revenue += it.unitPrice * it.quantity;
        byName.set(it.name, cur);
      }
    }
    const popular = [...byName.values()].sort((a, b) => b.quantity - a.quantity).slice(0, 6);

    const recent = [...orders]
      .reverse()
      .slice(0, 8)
      .map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        tokenNumber: o.tokenNumber,
        customerName: o.customerName,
        total: o.total,
        status: o.status,
        createdAt: o.createdAt.toISOString(),
      }));

    return {
      range,
      revenue,
      orders: orders.length,
      completed: completed.length,
      avgOrderMins,
      live,
      series,
      peak,
      popular,
      recent,
    };
  }

  private hourlySeries(paid: { createdAt: Date; total: number }[]) {
    const nowHour = new Date().getHours();
    const buckets = Array.from({ length: 24 }, (_, h) => ({
      label: `${String(h).padStart(2, '0')}`,
      revenue: 0,
      orders: 0,
    }));
    for (const o of paid) {
      const b = buckets[o.createdAt.getHours()]!;
      b.revenue += o.total;
      b.orders += 1;
    }
    // trim to business window up to current hour (7am → now, min 8 buckets)
    return buckets.slice(7, Math.max(15, nowHour + 1));
  }

  private dailySeries(paid: { createdAt: Date; total: number }[], start: Date, days: number) {
    const buckets = new Map<string, { label: string; revenue: number; orders: number }>();
    for (let i = 0; i < days; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      buckets.set(dayKey(d), { label: dayLabel(d), revenue: 0, orders: 0 });
    }
    for (const o of paid) {
      const b = buckets.get(dayKey(o.createdAt));
      if (b) {
        b.revenue += o.total;
        b.orders += 1;
      }
    }
    return [...buckets.values()];
  }

  async exportCsv(range: Range): Promise<string> {
    const start = rangeStart(range);
    const orders = await this.prisma.order.findMany({
      where: { createdAt: { gte: start } },
      include: { items: true, payment: true },
      orderBy: { createdAt: 'desc' },
    });
    const rows = [
      ['Order', 'Token', 'Customer', 'Items', 'Total (INR)', 'Payment', 'Status', 'Placed'],
      ...orders.map((o) => [
        o.orderNumber,
        String(o.tokenNumber),
        o.customerName,
        String(o.items.reduce((n, i) => n + i.quantity, 0)),
        (o.total / 100).toFixed(2),
        o.payment?.status ?? 'PENDING',
        o.status,
        o.createdAt.toISOString(),
      ]),
    ];
    return rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  }
}
