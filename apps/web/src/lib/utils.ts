import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

export const FOOD_TYPE_META = {
  VEG: { label: 'Veg', color: 'var(--veg)', dot: '#1a8d3f' },
  NON_VEG: { label: 'Non-Veg', color: 'var(--nonveg)', dot: '#d12a2a' },
  EGG: { label: 'Egg', color: 'var(--egg)', dot: '#d98a00' },
} as const;
