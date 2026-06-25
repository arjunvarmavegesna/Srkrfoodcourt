'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { MapPin, User } from 'lucide-react';
import { useAuthStore } from '@/store/auth';

export function Navbar() {
  const user = useAuthStore((s) => s.user);

  return (
    <header className="sticky top-0 z-40 glass border-b border-border/60">
      <div className="container flex h-16 items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2.5">
          <motion.div
            initial={{ rotate: -8, scale: 0.9 }}
            animate={{ rotate: 0, scale: 1 }}
            className="grid h-10 w-10 place-items-center rounded-2xl brand-gradient text-xl shadow-glow"
          >
            🍔
          </motion.div>
          <div className="leading-tight">
            <p className="font-display text-base font-extrabold">SRKR Food Court</p>
            <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
              <MapPin className="h-3 w-3" /> Campus Pickup Counter
            </p>
          </div>
        </Link>

        <Link
          href={user ? '/orders' : '/login'}
          className="grid h-10 w-10 place-items-center rounded-full border border-border bg-card shadow-sm transition active:scale-90"
          aria-label="Account"
        >
          <User className="h-5 w-5" />
        </Link>
      </div>
    </header>
  );
}
