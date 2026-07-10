'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { LogOut, Moon, Sun } from 'lucide-react';
import type { Role } from '@srkr/shared';
import { navForRole, ROLE_LABEL } from '@/lib/nav';
import { LogoMark } from './logo';
import { NotificationsBridge } from './notifications-bridge';
import { NotificationsBell } from './notifications-bell';
import { useAuthStore } from '@/store/auth';
import { useTheme } from '@/lib/theme';
import { cn } from '@/lib/utils';

export function AppShell({ role, children }: { role: Role; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const clear = useAuthStore((s) => s.clear);
  const { theme, toggle } = useTheme();
  const items = navForRole(role);

  const logout = () => {
    clear();
    router.replace('/login');
  };

  return (
    <div className="flex min-h-dvh bg-background">
      <NotificationsBridge role={role} />
      {/* Sidebar (desktop) */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-border bg-surface md:flex">
        <div className="flex h-16 items-center gap-2.5 px-5">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary text-primary-foreground">
            <LogoMark className="h-3/5 w-3/5" />
          </span>
          <div className="leading-none">
            <p className="text-[14px] font-extrabold tracking-tight">SRKR Admin</p>
            <p className="mt-1 text-[11px] font-medium text-muted-foreground">Food Court</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-2">
          {items.map(({ href, label, icon: Icon }) => {
            const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  'relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold transition-colors',
                  active ? 'text-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                {active && (
                  <motion.span
                    layoutId="nav-active"
                    className="absolute inset-0 -z-10 rounded-lg bg-muted"
                    transition={{ type: 'spring', stiffness: 500, damping: 38 }}
                  />
                )}
                <Icon className={cn('h-[1.15rem] w-[1.15rem]', active && 'text-primary')} />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-border p-3">
          <div className="mb-2 flex items-center gap-3 rounded-lg px-2 py-1.5">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-primary/12 text-xs font-bold text-primary">
              {(user?.name?.[0] ?? user?.phone?.[0] ?? 'S').toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-bold">{user?.name || 'Staff'}</p>
              <p className="text-[11px] text-muted-foreground">{ROLE_LABEL[role]}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <NotificationsBell />
            <button
              onClick={toggle}
              className="flex h-9 flex-1 items-center justify-center gap-2 rounded-lg border border-border text-[13px] font-semibold text-muted-foreground transition hover:bg-muted"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              {theme === 'dark' ? 'Light' : 'Dark'}
            </button>
            <button
              onClick={logout}
              className="grid h-9 w-9 place-items-center rounded-lg border border-border text-muted-foreground transition hover:bg-danger/10 hover:text-danger"
              aria-label="Log out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-surface/90 px-4 backdrop-blur md:hidden">
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-primary-foreground">
              <LogoMark className="h-3/5 w-3/5" />
            </span>
            <span className="text-sm font-extrabold">SRKR Admin</span>
          </div>
          <div className="flex items-center gap-1.5">
            <NotificationsBell />
            <button onClick={toggle} className="grid h-9 w-9 place-items-center rounded-lg text-muted-foreground">
              {theme === 'dark' ? <Sun className="h-[1.1rem] w-[1.1rem]" /> : <Moon className="h-[1.1rem] w-[1.1rem]" />}
            </button>
            <button onClick={logout} className="grid h-9 w-9 place-items-center rounded-lg text-muted-foreground">
              <LogOut className="h-[1.1rem] w-[1.1rem]" />
            </button>
          </div>
        </header>

        <main className="flex-1">{children}</main>

        {/* Mobile bottom nav (scrolls horizontally when there are many items) */}
        <nav className="no-scrollbar sticky bottom-0 z-30 flex items-stretch overflow-x-auto border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
          {items.map(({ href, label, icon: Icon }) => {
            const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className="flex min-w-[4.75rem] shrink-0 flex-col items-center justify-center gap-0.5 py-2"
              >
                <Icon className={cn('h-[1.3rem] w-[1.3rem]', active ? 'text-primary' : 'text-muted-foreground')} />
                <span className={cn('text-[10px] font-bold', active ? 'text-primary' : 'text-muted-foreground')}>
                  {label.split(' ')[0]}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
