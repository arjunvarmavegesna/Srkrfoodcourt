'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import type { Role } from '@srkr/shared';
import { useAuthStore } from '@/store/auth';

/**
 * Gate a page behind authentication + a set of roles.
 * Redirects to login if unauthenticated; returns `authorized=false` if the
 * logged-in user lacks the role (page can then render an "access denied" view).
 */
export function useRequireRole(roles: Role[], redirect = '/login') {
  const router = useRouter();
  const hydrated = useAuthStore((s) => s.hydrated);
  const token = useAuthStore((s) => s.accessToken);
  const user = useAuthStore((s) => s.user);

  useEffect(() => {
    if (hydrated && !token) {
      const next = typeof window !== 'undefined' ? window.location.pathname : '/';
      router.replace(`${redirect}?next=${encodeURIComponent(next)}`);
    }
  }, [hydrated, token, router, redirect]);

  return {
    ready: hydrated,
    authed: !!token,
    authorized: !!user && roles.includes(user.role),
    role: user?.role,
  };
}
