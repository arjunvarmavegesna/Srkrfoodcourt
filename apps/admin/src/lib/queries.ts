'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { AuthResult, ManageOrdersQuery, Order, OrderStatus, Paginated } from '@srkr/shared';
import { api } from './api';

function toQuery(params: Record<string, unknown>): string {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '' && v !== 'all') sp.set(k, String(v));
  });
  const s = sp.toString();
  return s ? `?${s}` : '';
}

// ---------- auth (staff login = phone + OTP, role-gated) ----------
export function useRequestOtp() {
  return useMutation({
    mutationFn: (phone: string) =>
      api<{ message: string; devCode?: string }>('/auth/otp/request', {
        method: 'POST',
        auth: false,
        body: { phone },
      }),
  });
}

export function useVerifyOtp() {
  return useMutation({
    mutationFn: (input: { phone: string; code: string }) =>
      api<AuthResult>('/auth/otp/verify', { method: 'POST', auth: false, body: input }),
  });
}

// ---------- pickup / billing clerk ----------
export function useReadyOrders(opts?: { refetchInterval?: number }) {
  return useQuery({
    queryKey: ['pickup', 'ready'],
    queryFn: () => api<Order[]>('/orders/pickup/ready'),
    refetchInterval: opts?.refetchInterval ?? 15_000,
    refetchOnWindowFocus: true,
  });
}

export function useVerifyPickup() {
  return useMutation({
    mutationFn: (otp: string) =>
      api<Order>('/orders/pickup/verify', { method: 'POST', body: { otp } }),
  });
}

// ---------- order status ----------
export function useAdvanceStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ orderId, status }: { orderId: string; status: OrderStatus }) =>
      api<Order>(`/orders/${orderId}/status`, { method: 'PATCH', body: { status } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['pickup'] });
      qc.invalidateQueries({ queryKey: ['kitchen'] });
    },
  });
}

// ---------- analytics (manager+) ----------
export interface Dashboard {
  range: 'today' | 'week' | 'month';
  revenue: number;
  orders: number;
  completed: number;
  avgOrderMins: number;
  live: { pending: number; preparing: number; ready: number };
  series: { label: string; revenue: number; orders: number }[];
  peak: { hour: number; orders: number }[];
  popular: { name: string; quantity: number; revenue: number }[];
  recent: {
    id: string;
    orderNumber: string;
    tokenNumber: number;
    customerName: string;
    total: number;
    status: OrderStatus;
    createdAt: string;
  }[];
}

export function useDashboard(range: 'today' | 'week' | 'month') {
  return useQuery({
    queryKey: ['dashboard', range],
    queryFn: () => api<Dashboard>(`/analytics/dashboard?range=${range}`),
    refetchInterval: 30_000,
    placeholderData: (prev) => prev,
  });
}

// ---------- orders (manager+) ----------
export function useManageOrders(params: Partial<ManageOrdersQuery>) {
  return useQuery({
    queryKey: ['manage-orders', params],
    queryFn: () => api<Paginated<Order>>(`/orders/manage${toQuery(params)}`),
    placeholderData: (prev) => prev,
  });
}

export function useManageOrder(id: string | null) {
  return useQuery({
    queryKey: ['manage-order', id],
    queryFn: () => api<Order>(`/orders/manage/${id}`),
    enabled: !!id,
  });
}

// ---------- kitchen queue (staff) ----------
export function useKitchenQueue(opts?: { refetchInterval?: number }) {
  return useQuery({
    queryKey: ['kitchen', 'active'],
    queryFn: () => api<Order[]>('/orders/kitchen/active'),
    refetchInterval: opts?.refetchInterval ?? 15_000,
  });
}
