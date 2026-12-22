import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium tracking-tight border whitespace-nowrap',
  {
    variants: {
      variant: {
        neutral: 'bg-hover text-fg-secondary border-border-subtle',
        success: 'bg-success-subtle text-success border-success/20',
        warning: 'bg-warning-subtle text-warning border-warning/25',
        danger: 'bg-danger-subtle text-danger border-danger/25',
        info: 'bg-info-subtle text-info border-info/25',
      },
    },
    defaultVariants: {
      variant: 'neutral',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
