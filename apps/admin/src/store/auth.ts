'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Role, User } from '@srkr/shared';

export const STAFF_ROLES: Role[] = ['SUPER_ADMIN', 'ADMIN', 'KITCHEN_STAFF', 'CASHIER'];

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: User | null;
  hydrated: boolean;
  setSession: (s: { accessToken: string; refreshToken: string; user: User }) => void;
  setTokens: (t: { accessToken: string; refreshToken: string }) => void;
  clear: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken: null,
      refreshToken: null,
      user: null,
      hydrated: false,
      setSession: ({ accessToken, refreshToken, user }) => set({ accessToken, refreshToken, user }),
      setTokens: ({ accessToken, refreshToken }) => set({ accessToken, refreshToken }),
      clear: () => set({ accessToken: null, refreshToken: null, user: null }),
    }),
    {
      name: 'srkr-admin-auth',
      onRehydrateStorage: () => (state) => {
        if (state) state.hydrated = true;
      },
    },
  ),
);

export const isStaff = (role?: Role | null): boolean => !!role && STAFF_ROLES.includes(role);
