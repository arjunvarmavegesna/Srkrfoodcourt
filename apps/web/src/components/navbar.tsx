'use client';

import Link from 'next/link';
import { Bell, MapPin } from 'lucide-react';
import { LogoMark } from './logo';

/** Slim brand bar. Primary navigation lives in the bottom tab bar. */
export function Navbar() {
  return (
    <header className="sticky top-0 z-30 glass">
      <div className="container flex h-14 items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary text-primary-foreground shadow-btn">
            <LogoMark className="h-3/5 w-3/5" />
          </span>
          <div className="leading-none">
            <p className="font-display text-[15px] font-extrabold tracking-tight">SRKR Food Court</p>
            <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
              <MapPin className="h-3 w-3" /> Campus Pickup Counter
            </p>
          </div>
        </Link>

        <button
          className="grid h-9 w-9 place-items-center rounded-full border border-border bg-card text-foreground shadow-xs transition active:scale-90"
          aria-label="Notifications"
        >
          <Bell className="h-[1.1rem] w-[1.1rem]" />
        </button>
      </div>
    </header>
  );
}
