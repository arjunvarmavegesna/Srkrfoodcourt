'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronRight, HelpCircle, LogOut, Receipt, Sparkles } from 'lucide-react';
import { BottomNav } from '@/components/bottom-nav';
import { useRequireAuth } from '@/hooks/use-require-auth';
import { useAuthStore } from '@/store/auth';

export default function ProfilePage() {
  const router = useRouter();
  const { ready, authed } = useRequireAuth();
  const user = useAuthStore((s) => s.user);
  const clear = useAuthStore((s) => s.clear);

  if (!ready || !authed) return null;

  const initial = (user?.name?.trim()?.[0] ?? user?.phone?.[0] ?? 'U').toUpperCase();

  const links = [
    { href: '/orders', icon: Receipt, label: 'My orders', desc: 'Track & re-order' },
    { href: 'mailto:support@thinkaisolutions.com', icon: HelpCircle, label: 'Help & support', desc: 'We’re here to help' },
  ];

  return (
    <div className="min-h-dvh pb-24">
      <header className="sticky top-0 z-30 glass">
        <div className="container flex h-14 items-center">
          <h1 className="font-display text-lg font-extrabold tracking-tight">Profile</h1>
        </div>
      </header>

      <main className="container space-y-5 py-4">
        {/* Identity */}
        <section className="flex items-center gap-4 rounded-3xl border border-border bg-card p-5 shadow-soft">
          <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-primary font-display text-2xl font-extrabold text-primary-foreground shadow-btn">
            {initial}
          </div>
          <div className="min-w-0">
            <p className="truncate font-display text-xl font-extrabold tracking-tight">
              {user?.name || 'Hungry student'}
            </p>
            <p className="text-sm text-muted-foreground">+91 {user?.phone}</p>
          </div>
        </section>

        {/* Links */}
        <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-soft">
          {links.map(({ href, icon: Icon, label, desc }, i) => (
            <Link
              key={label}
              href={href}
              className={`flex items-center gap-3.5 px-4 py-3.5 transition active:bg-muted hover:bg-muted ${
                i > 0 ? 'border-t border-border' : ''
              }`}
            >
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-secondary text-foreground">
                <Icon className="h-[1.1rem] w-[1.1rem]" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold">{label}</span>
                <span className="block text-xs text-muted-foreground">{desc}</span>
              </span>
              <ChevronRight className="h-5 w-5 text-muted-foreground" />
            </Link>
          ))}
        </section>

        {/* Logout */}
        <button
          onClick={() => {
            clear();
            router.replace('/');
          }}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-border bg-card py-3.5 text-sm font-bold text-danger shadow-soft transition active:scale-[0.99] hover:bg-danger/5"
        >
          <LogOut className="h-4 w-4" /> Log out
        </button>

        <div className="flex flex-col items-center gap-1 pt-2 text-center">
          <span className="inline-flex items-center gap-1 text-[13px] font-bold tracking-tight">
            <Sparkles className="h-3.5 w-3.5 text-primary" /> SRKR Food Court
          </span>
          <p className="text-[11px] text-muted-foreground">Crafted by ThinkAiSolutions · v2</p>
        </div>
      </main>

      <BottomNav />
    </div>
  );
}
