import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium transition-colors',
  {
    variants: {
      tone: {
        silver: 'bg-[#363636] text-[#C0C0C0] border-[#4A4A4A]',
        red: 'bg-[#E63946]/15 text-[#FF6B76] border-[#E63946]/40',
        green: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
        amber: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
        blue: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
      },
    },
    defaultVariants: {
      tone: 'silver',
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, tone, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}
