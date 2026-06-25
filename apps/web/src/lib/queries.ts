'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  AuthResult,
  Category,
  CreateOrderInput,
  Order,
  OrderStatus,
  Product,
  ProductQuery,
  RazorpayOrder,
} from '@srkr/shared';
import { api } from './api';

export interface Paginated<T> {
  data: T[];
  meta: { page: number; limit: number; total: number; totalPages: number; hasNext: boolean };
}

// ---------- catalog ----------
export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: () => api<Category[]>('/categories', { auth: false }),
    staleTime: 5 * 60_000,
  });
}

function toQueryString(params: Partial<ProductQuery>): string {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== '' && v !== null) sp.set(k, String(v));
  });
  const s = sp.toString();
  return s ? `?${s}` : '';
}

export function useProducts(params: Partial<ProductQuery> = {}) {
  return useQuery({
    queryKey: ['products', params],
    queryFn: () => api<Paginated<Product>>(`/products${toQueryString(params)}`, { auth: false }),
    staleTime: 60_000,
  });
}

export function useProduct(slug: string) {
  return useQuery({
    queryKey: ['product', slug],
    queryFn: () => api<Product>(`/products/${slug}`, { auth: false }),
    enabled: !!slug,
  });
}

// ---------- auth ----------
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

// ---------- orders ----------
export function useCreateOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateOrderInput) =>
      api<Order>('/orders', { method: 'POST', body: input }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['orders'] }),
  });
}

export function useOrder(orderId: string, options?: { refetchInterval?: number }) {
  return useQuery({
    queryKey: ['order', orderId],
    queryFn: () => api<Order>(`/orders/${orderId}`),
    enabled: !!orderId,
    refetchInterval: options?.refetchInterval,
  });
}

export function useMyOrders() {
  return useQuery({ queryKey: ['orders'], queryFn: () => api<Order[]>('/orders') });
}

// ---------- kitchen (staff) ----------
export function useKitchenQueue() {
  return useQuery({
    queryKey: ['kitchen', 'active'],
    queryFn: () => api<Order[]>('/orders/kitchen/active'),
    refetchInterval: 20_000,
    refetchOnWindowFocus: true,
  });
}

export function useAdvanceStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ orderId, status }: { orderId: string; status: OrderStatus }) =>
      api<Order>(`/orders/${orderId}/status`, { method: 'PATCH', body: { status } }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['kitchen'] });
      qc.invalidateQueries({ queryKey: ['orders'] });
    },
  });
}

// ---------- payments ----------
export function useCreatePayment() {
  return useMutation({
    mutationFn: (orderId: string) =>
      api<RazorpayOrder>('/payments/create', { method: 'POST', body: { orderId } }),
  });
}

export function useVerifyPayment() {
  return useMutation({
    mutationFn: (input: {
      orderId: string;
      razorpayOrderId: string;
      razorpayPaymentId: string;
      razorpaySignature: string;
    }) => api<{ status: 'PAID'; orderId: string }>('/payments/verify', { method: 'POST', body: input }),
  });
}
