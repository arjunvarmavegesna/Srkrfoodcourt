'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bell, LogOut, MonitorSmartphone, Settings as SettingsIcon, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useRevokeAllSessions, useSessions } from '@/lib/queries';
import { useRequireRole } from '@/hooks/use-require-role';
import { requestNotifyPermission } from '@/lib/notify';
import { useAuthStore } from '@/store/auth';

function deviceName(ua: string | null): string {
  if (!ua) return 'Unknown device';
  if (/iphone/i.test(ua)) return 'iPhone';
  if (/android/i.test(ua)) return 'Android';
  if (/ipad/i.test(ua)) return 'iPad';
  if (/mac/i.test(ua)) return 'Mac';
  if (/windows/i.test(ua)) return 'Windows PC';
  return 'Browser';
}

export default function SettingsPage() {
  const { ready } = useRequireRole();
  const router = useRouter();
  const { data: sessions, isLoading } = useSessions();
  const revokeAll = useRevokeAllSessions();
  const clear = useAuthStore((s) => s.clear);
  const [perm, setPerm] = useState<NotificationPermission>('default');

  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) setPerm(Notification.permission);
  }, []);

  if (!ready) return null;

  const signOutEverywhere = async () => {
    if (!confirm('Sign out of all devices? You’ll need to log in again.')) return;
    try {
      await revokeAll.mutateAsync();
      clear();
      router.replace('/login');
    } catch {
      toast.error('Could not sign out everywhere');
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-6 flex items-center gap-2">
        <SettingsIcon className="h-6 w-6 text-primary" />
        <h1 className="text-2xl font-extrabold tracking-tight">Settings</h1>
      </div>

      {/* Notifications */}
      <Card className="mb-4 p-5">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/12 text-primary"><Bell className="h-5 w-5" /></span>
          <div className="flex-1">
            <h2 className="font-bold">Browser alerts</h2>
            <p className="text-sm text-muted-foreground">
              Get notified for new orders, ready pickups, kitchen delays and failed payments — even in another tab.
            </p>
            <div className="mt-3">
              {perm === 'granted' ? (
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-success/12 px-3 py-1.5 text-[13px] font-bold text-success"><ShieldCheck className="h-4 w-4" /> Enabled</span>
              ) : perm === 'denied' ? (
                <span className="text-[13px] font-semibold text-danger">Blocked in your browser settings — enable notifications for this site.</span>
              ) : (
                <Button size="sm" onClick={() => requestNotifyPermission().then(setPerm)}><Bell className="h-4 w-4" /> Enable alerts</Button>
              )}
            </div>
          </div>
        </div>
      </Card>

      {/* Sessions */}
      <Card className="p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-bold"><MonitorSmartphone className="h-5 w-5 text-primary" /> Active sessions</h2>
          <span className="text-xs text-muted-foreground">{sessions?.length ?? 0} device{(sessions?.length ?? 0) === 1 ? '' : 's'}</span>
        </div>
        {isLoading ? (
          <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
        ) : sessions && sessions.length ? (
          <div className="rounded-xl border border-border">
            {sessions.map((s, i) => (
              <div key={s.id} className={`flex items-center justify-between gap-3 px-3.5 py-2.5 ${i > 0 ? 'border-t border-border' : ''}`}>
                <div className="min-w-0">
                  <p className="text-sm font-semibold">{deviceName(s.userAgent)}</p>
                  <p className="text-xs text-muted-foreground">{s.ip ?? 'unknown IP'} · {new Date(s.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="py-4 text-center text-sm text-muted-foreground">No active sessions.</p>
        )}
        <Button variant="danger" className="mt-4 w-full" loading={revokeAll.isPending} onClick={signOutEverywhere}>
          <LogOut className="h-4 w-4" /> Sign out of all devices
        </Button>
      </Card>
    </div>
  );
}
