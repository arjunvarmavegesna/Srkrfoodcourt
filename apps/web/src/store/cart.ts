'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Product } from '@srkr/shared';

export interface CartLine {
  product: Product;
  quantity: number;
  note?: string;
}

interface CartState {
  lines: CartLine[];
  add: (product: Product, quantity?: number, note?: string) => void;
  setQuantity: (productId: string, quantity: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
  count: () => number;
  subtotal: () => number;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      lines: [],
      add: (product, quantity = 1, note) =>
        set((state) => {
          const existing = state.lines.find((l) => l.product.id === product.id);
          if (existing) {
            return {
              lines: state.lines.map((l) =>
                l.product.id === product.id
                  ? { ...l, quantity: Math.min(20, l.quantity + quantity), note: note ?? l.note }
                  : l,
              ),
            };
          }
          return { lines: [...state.lines, { product, quantity, note }] };
        }),
      setQuantity: (productId, quantity) =>
        set((state) => ({
          lines:
            quantity <= 0
              ? state.lines.filter((l) => l.product.id !== productId)
              : state.lines.map((l) =>
                  l.product.id === productId ? { ...l, quantity: Math.min(20, quantity) } : l,
                ),
        })),
      remove: (productId) =>
        set((state) => ({ lines: state.lines.filter((l) => l.product.id !== productId) })),
      clear: () => set({ lines: [] }),
      count: () => get().lines.reduce((n, l) => n + l.quantity, 0),
      subtotal: () => get().lines.reduce((sum, l) => sum + l.product.price * l.quantity, 0),
    }),
    { name: 'srkr-cart' },
  ),
);
