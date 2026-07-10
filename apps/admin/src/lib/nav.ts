import {
  ChefHat,
  FolderTree,
  LayoutDashboard,
  ListOrdered,
  PackageCheck,
  ScanLine,
  Settings,
  ShieldCheck,
  Tag,
  Users,
  UtensilsCrossed,
} from 'lucide-react';
import type { Role } from '@srkr/shared';

export interface NavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  roles: Role[];
}

export const NAV: NavItem[] = [
  { href: '/', label: 'Overview', icon: LayoutDashboard, roles: ['SUPER_ADMIN', 'ADMIN'] },
  { href: '/orders', label: 'Orders', icon: ListOrdered, roles: ['SUPER_ADMIN', 'ADMIN'] },
  { href: '/products', label: 'Products', icon: UtensilsCrossed, roles: ['SUPER_ADMIN', 'ADMIN'] },
  { href: '/categories', label: 'Categories', icon: FolderTree, roles: ['SUPER_ADMIN', 'ADMIN'] },
  { href: '/coupons', label: 'Coupons', icon: Tag, roles: ['SUPER_ADMIN', 'ADMIN'] },
  { href: '/customers', label: 'Customers', icon: Users, roles: ['SUPER_ADMIN', 'ADMIN'] },
  { href: '/staff', label: 'Staff', icon: ShieldCheck, roles: ['SUPER_ADMIN'] },
  { href: '/pickup', label: 'Pickup Verify', icon: ScanLine, roles: ['CASHIER', 'ADMIN', 'SUPER_ADMIN'] },
  { href: '/ready', label: 'Ready Orders', icon: PackageCheck, roles: ['CASHIER', 'ADMIN', 'SUPER_ADMIN'] },
  { href: '/kitchen', label: 'Kitchen', icon: ChefHat, roles: ['KITCHEN_STAFF', 'ADMIN', 'SUPER_ADMIN'] },
  { href: '/settings', label: 'Settings', icon: Settings, roles: ['SUPER_ADMIN', 'ADMIN', 'KITCHEN_STAFF', 'CASHIER'] },
];

export function navForRole(role: Role): NavItem[] {
  return NAV.filter((n) => n.roles.includes(role));
}

/** Where a role lands after login. */
export function landingFor(role: Role): string {
  if (role === 'CASHIER') return '/pickup';
  if (role === 'KITCHEN_STAFF') return '/kitchen';
  return '/';
}

export const ROLE_LABEL: Record<Role, string> = {
  SUPER_ADMIN: 'Super Admin',
  ADMIN: 'Manager',
  KITCHEN_STAFF: 'Kitchen Staff',
  CASHIER: 'Billing Clerk',
  CUSTOMER: 'Customer',
};
