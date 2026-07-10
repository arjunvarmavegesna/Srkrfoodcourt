import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold leading-none',
  {
    variants: {
      variant: {
        neutral: 'bg-secondary text-secondary-foreground',
        solid: 'bg-foreground text-background',
        primary: 'bg-primary/10 text-primary',
        accent: 'bg-accent text-accent-foreground',
        success: 'bg-success/12 text-success',
        danger: 'bg-danger/12 text-danger',
        glass: 'bg-black/60 text-white',
      },
    },
    defaultVariants: { variant: 'neutral' },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
