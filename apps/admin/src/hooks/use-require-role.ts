'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import type { Role } from '@srkr/shared';
import { isStaff, useAuthStore } from '@/store/auth';
import { landingFor } from '@/lib/nav';

/**
 * Gate a page to staff (optionally specific roles). Redirects to /login when not
 * authenticated, or to the role's landing page when the role lacks access.
 */
export function useRequireRole(allowed?: Role[]) {
  const router = useRouter();
  const pathname = usePathname();
  const hydrated = useAuthStore((s) => s.hydrated);
  const token = useAuthStore((s) => s.accessToken);
  const user = useAuthStore((s) => s.user);

  useEffect(() => {
    if (!hydrated) return;
    if (!token || !isStaff(user?.role)) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
      return;
    }
    if (allowed && user && !allowed.includes(user.role)) {
      router.replace(landingFor(user.role));
    }
  }, [hydrated, token, user, allowed, router, pathname]);

  const ready = hydrated && !!token && isStaff(user?.role);
  const authorized = ready && (!allowed || (user ? allowed.includes(user.role) : false));
  return { ready: authorized, user };
}
