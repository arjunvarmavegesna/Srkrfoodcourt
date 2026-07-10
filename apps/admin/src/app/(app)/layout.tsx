'use client';

import { AppShell } from '@/components/app-shell';
import { useRequireRole } from '@/hooks/use-require-role';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { ready, user } = useRequireRole();

  if (!ready || !user) {
    return <div className="min-h-dvh bg-background" />;
  }

  return <AppShell role={user.role}>{children}</AppShell>;
}
