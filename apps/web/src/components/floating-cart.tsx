'use client';

import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ShoppingBag } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { formatINR } from '@srkr/shared';
import { useCartStore } from '@/store/cart';

/**
 * Minimal sticky cart bar. Floats just above the bottom tab bar on the
 * primary destinations (it is hidden on flows that have their own action bar).
 */
export function FloatingCart() {
  const count = useCartStore((s) => s.lines.reduce((n, l) => n + l.quantity, 0));
  const subtotal = useCartStore((s) => s.lines.reduce((sum, l) => sum + l.product.price * l.quantity, 0));
  const pathname = usePathname();

  const hideOn = ['/cart', '/checkout', '/login', '/product', '/order'];
  const hidden = count === 0 || hideOn.some((p) => pathname.startsWith(p));

  // sits above the 4rem-tall bottom nav
  const bottom = 'calc(4.75rem + env(safe-area-inset-bottom))';

  return (
    <AnimatePresence>
      {!hidden && (
        <motion.div
          initial={{ y: 90, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 90, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
          className="fixed inset-x-0 z-40 px-5"
          style={{ bottom }}
        >
          <Link
            href="/cart"
            className="mx-auto flex h-14 max-w-md items-center justify-between rounded-2xl bg-primary px-4 text-primary-foreground shadow-pop transition active:scale-[0.99]"
          >
            <span className="flex items-center gap-3 font-bold">
              <span className="relative grid h-9 w-9 place-items-center rounded-xl bg-white/15">
                <ShoppingBag className="h-[1.15rem] w-[1.15rem]" />
                <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[11px] font-extrabold text-accent-foreground tnum">
                  {count}
                </span>
              </span>
              <span className="tnum">{formatINR(subtotal)}</span>
            </span>
            <span className="flex items-center gap-1.5 text-sm font-bold">
              View cart <ArrowRight className="h-4 w-4" />
            </span>
          </Link>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
