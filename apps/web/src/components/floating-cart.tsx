'use client';

import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { ShoppingBag, ArrowRight } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { formatINR } from '@srkr/shared';
import { useCartStore } from '@/store/cart';

/** Sticky bottom cart bar — appears whenever the cart has items. */
export function FloatingCart() {
  const count = useCartStore((s) => s.lines.reduce((n, l) => n + l.quantity, 0));
  const subtotal = useCartStore((s) => s.lines.reduce((sum, l) => sum + l.product.price * l.quantity, 0));
  const pathname = usePathname();

  const hideOn = ['/cart', '/checkout', '/login'];
  const hidden = count === 0 || hideOn.some((p) => pathname.startsWith(p));

  return (
    <AnimatePresence>
      {!hidden && (
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 400, damping: 30 }}
          className="fixed inset-x-0 bottom-0 z-50 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
        >
          <Link
            href="/cart"
            className="container flex h-14 items-center justify-between rounded-2xl brand-gradient px-4 text-primary-foreground shadow-glow"
          >
            <span className="flex items-center gap-2.5 font-semibold">
              <span className="relative">
                <ShoppingBag className="h-5 w-5" />
                <span className="absolute -right-2 -top-2 grid h-4 min-w-4 place-items-center rounded-full bg-white px-1 text-[10px] font-bold text-primary">
                  {count}
                </span>
              </span>
              {formatINR(subtotal)}
            </span>
            <span className="flex items-center gap-1 text-sm font-bold">
              View Cart <ArrowRight className="h-4 w-4" />
            </span>
          </Link>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
