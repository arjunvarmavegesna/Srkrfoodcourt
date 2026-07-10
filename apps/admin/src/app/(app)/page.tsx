'use client';

import Link from 'next/link';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { Clock, Download, IndianRupee, ShoppingBag, Timer, TrendingUp } from 'lucide-react';
import { formatINR, type OrderStatus } from '@srkr/shared';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useDashboard, type Dashboard } from '@/lib/queries';
import { api } from '@/lib/api';
import { useRequireRole } from '@/hooks/use-require-role';
import { ORDER_STATUS_LABEL, ORDER_STATUS_VARIANT } from '@/lib/order-ui';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

type Range = 'today' | 'week' | 'month';
const RANGES: { value: Range; label: string }[] = [
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
];

export default function DashboardPage() {
  const { ready, user } = useRequireRole(['SUPER_ADMIN', 'ADMIN']);
  const [range, setRange] = useState<Range>('today');
  const { data, isLoading } = useDashboard(range);

  if (!ready) return null;

  const exportCsv = async () => {
    const csv = await api<string>(`/analytics/export?range=${range}`);
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `srkr-orders-${range}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      {/* header */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">
            Welcome{user?.name ? `, ${user.name.split(' ')[0]}` : ''} 👋
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">Live snapshot of the food court.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-border bg-surface p-0.5">
            {RANGES.map((r) => (
              <button
                key={r.value}
                onClick={() => setRange(r.value)}
                className={cn(
                  'relative rounded-md px-3 py-1.5 text-[13px] font-bold transition-colors',
                  range === r.value ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {range === r.value && (
                  <motion.span layoutId="range-pill" className="absolute inset-0 -z-10 rounded-md bg-primary" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />
                )}
                {r.label}
              </button>
            ))}
          </div>
          <button
            onClick={exportCsv}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-[13px] font-bold text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            <Download className="h-4 w-4" /> CSV
          </button>
        </div>
      </div>

      {/* stat tiles */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Revenue" icon={IndianRupee} tone="text-success" loading={isLoading} value={data ? formatINR(data.revenue) : ''} />
        <Stat label="Orders" icon={ShoppingBag} tone="text-primary" loading={isLoading} value={data ? String(data.orders) : ''} />
        <Stat label="Avg order time" icon={Timer} tone="text-warning" loading={isLoading} value={data ? `${data.avgOrderMins}m` : ''} />
        <Stat label="Completed" icon={TrendingUp} tone="text-foreground" loading={isLoading} value={data ? String(data.completed) : ''} />
      </div>

      {/* live strip */}
      {data && (
        <div className="mt-3 flex flex-wrap gap-2">
          <LivePill label="Pending" value={data.live.pending} tone="bg-muted text-muted-foreground" />
          <LivePill label="Preparing" value={data.live.preparing} tone="bg-warning/14 text-warning" />
          <LivePill label="Ready" value={data.live.ready} tone="bg-success/14 text-success" />
        </div>
      )}

      {/* charts */}
      <div className="mt-4 grid gap-3 lg:grid-cols-5">
        <Card className="p-5 lg:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-bold">Revenue</h2>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-success">
              <IndianRupee className="h-3.5 w-3.5" />{data ? formatINR(data.revenue) : '—'}
            </span>
          </div>
          {isLoading || !data ? <Skeleton className="h-40 w-full" /> : <RevenueChart series={data.series} />}
        </Card>

        <Card className="p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-bold">Peak hours</h2>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </div>
          {isLoading || !data ? <Skeleton className="h-40 w-full" /> : <PeakHours peak={data.peak} />}
        </Card>
      </div>

      {/* popular + recent */}
      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-3 font-bold">Popular food</h2>
          {isLoading || !data ? (
            <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-9 w-full" />)}</div>
          ) : data.popular.length ? (
            <div className="space-y-1">
              {data.popular.map((p, i) => (
                <div key={p.name} className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-muted">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-primary/12 text-xs font-extrabold text-primary tnum">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">{p.name}</span>
                  <span className="text-xs text-muted-foreground tnum">{p.quantity} sold</span>
                  <span className="w-20 text-right text-sm font-bold tnum">{formatINR(p.revenue)}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">No sales in this range yet.</p>
          )}
        </Card>

        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-bold">Recent orders</h2>
            <Link href="/orders" className="text-[13px] font-bold text-primary hover:underline">View all</Link>
          </div>
          {isLoading || !data ? (
            <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-9 w-full" />)}</div>
          ) : data.recent.length ? (
            <div className="space-y-1">
              {data.recent.map((o) => (
                <Link key={o.id} href="/orders" className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-muted">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-muted font-mono text-sm font-bold tnum">{o.tokenNumber}</span>
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">{o.customerName}</span>
                  <Badge variant={ORDER_STATUS_VARIANT[o.status as OrderStatus]}>{ORDER_STATUS_LABEL[o.status as OrderStatus]}</Badge>
                  <span className="w-16 text-right text-sm font-bold tnum">{formatINR(o.total)}</span>
                </Link>
              ))}
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">No orders yet.</p>
          )}
        </Card>
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  icon: Icon,
  tone,
  loading,
}: {
  label: string;
  value: string;
  icon: typeof IndianRupee;
  tone: string;
  loading: boolean;
}) {
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">{label}</span>
        <Icon className={cn('h-4 w-4', tone)} />
      </div>
      {loading ? <Skeleton className="mt-2 h-8 w-20" /> : <p className={cn('mt-1 text-2xl font-extrabold tnum', tone)}>{value}</p>}
    </Card>
  );
}

function LivePill({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold', tone)}>
      {label} <span className="tnum">{value}</span>
    </span>
  );
}

function RevenueChart({ series }: { series: Dashboard['series'] }) {
  const max = Math.max(1, ...series.map((s) => s.revenue));
  const n = series.length;
  const pts = series.map((s, i) => {
    const x = n > 1 ? (i / (n - 1)) * 100 : 50;
    const y = 40 - (s.revenue / max) * 34 - 3;
    return [x, y] as const;
  });
  const line = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`).join(' ');
  const area = `${line} L100 40 L0 40 Z`;
  const showLabels = series.filter((_, i) => i % Math.ceil(n / 6) === 0);

  return (
    <div>
      <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="h-40 w-full" role="img" aria-label="Revenue trend">
        {[10, 20, 30].map((y) => (
          <line key={y} x1="0" y1={y} x2="100" y2={y} stroke="hsl(var(--border))" strokeWidth="0.4" vectorEffect="non-scaling-stroke" />
        ))}
        <path d={area} fill="hsl(var(--primary))" opacity="0.12" />
        <path d={line} fill="none" stroke="hsl(var(--primary))" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="mt-2 flex justify-between text-[10px] font-medium text-muted-foreground tnum">
        {showLabels.map((s, i) => <span key={i}>{s.label}</span>)}
      </div>
    </div>
  );
}

function PeakHours({ peak }: { peak: Dashboard['peak'] }) {
  // show the campus window 8:00–22:00
  const window = peak.filter((p) => p.hour >= 8 && p.hour <= 22);
  const max = Math.max(1, ...window.map((p) => p.orders));
  const fmt = (h: number) => (h === 12 ? '12p' : h < 12 ? `${h}a` : `${h - 12}p`);
  return (
    <div>
      <div className="flex h-40 items-end gap-1">
        {window.map((p) => (
          <div key={p.hour} className="group flex flex-1 flex-col items-center justify-end" title={`${fmt(p.hour)} · ${p.orders} orders`}>
            <div
              className="w-full rounded-t bg-primary/80 transition-colors group-hover:bg-primary"
              style={{ height: `${(p.orders / max) * 100}%`, minHeight: p.orders > 0 ? 4 : 0 }}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[10px] font-medium text-muted-foreground">
        <span>8a</span><span>1p</span><span>6p</span><span>10p</span>
      </div>
    </div>
  );
}
