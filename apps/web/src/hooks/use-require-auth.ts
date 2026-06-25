'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth';

/** Redirect to /login if the user isn't authenticated (after hydration). */
export function useRequireAuth(redirect = '/login') {
  const router = useRouter();
  const hydrated = useAuthStore((s) => s.hydrated);
  const token = useAuthStore((s) => s.accessToken);

  useEffect(() => {
    if (hydrated && !token) {
      const next = typeof window !== 'undefined' ? window.location.pathname : '/';
      router.replace(`${redirect}?next=${encodeURIComponent(next)}`);
    }
  }, [hydrated, token, router, redirect]);

  return { ready: hydrated, authed: !!token };
}
