'use client';

import { create } from 'zustand';

export type NotifKind = 'new' | 'ready' | 'failed' | 'delay';

export interface Notif {
  id: string;
  kind: NotifKind;
  title: string;
  body: string;
  at: number;
}

interface NotifState {
  items: Notif[];
  unread: number;
  push: (n: Omit<Notif, 'id' | 'at'>) => void;
  markRead: () => void;
  clear: () => void;
}

export const useNotifications = create<NotifState>((set) => ({
  items: [],
  unread: 0,
  push: (n) =>
    set((s) => ({
      items: [{ ...n, id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, at: Date.now() }, ...s.items].slice(0, 40),
      unread: s.unread + 1,
    })),
  markRead: () => set({ unread: 0 }),
  clear: () => set({ items: [], unread: 0 }),
}));
