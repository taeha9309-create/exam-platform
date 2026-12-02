import { cva, type VariantProps } from 'class-variance-authority';
import { forwardRef, type HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

// 색만으로 의미를 전하지 않는다: 상태 표시에는 StatusBadge(아이콘+글자+색)를 쓴다. Badge는 그 바탕이 되는 색 칩이다.
export const badgeVariants = cva(
  'box-border inline-flex items-center gap-1 whitespace-nowrap rounded-button border px-2 py-0.5 text-sm font-medium leading-tight',
  {
    variants: {
      variant: {
        ok: 'border-ok/30 bg-ok/10 text-ok',
        attention: 'border-attention/30 bg-attention/10 text-attention',
        danger: 'border-danger/30 bg-danger/10 text-danger',
        info: 'border-info/30 bg-info/10 text-info',
        neutral: 'border-neutral/30 bg-neutral/10 text-neutral',
      },
    },
    defaultVariants: { variant: 'neutral' },
  },
);

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(function Badge({ className, variant, ...props }, ref) {
  return <span ref={ref} className={cn(badgeVariants({ variant }), className)} {...props} />;
});
