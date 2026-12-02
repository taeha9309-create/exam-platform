import { cva, type VariantProps } from 'class-variance-authority';
import { forwardRef, type HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

// 배지는 항상 연회색(surface-strong) 알약이다. 의미(상태)는 배경이 아니라 글자·아이콘 색으로만 전한다.
// 색만으로 의미를 전하지 않는다: 상태 표시에는 StatusBadge(아이콘+글자+색)를 쓴다.
export const badgeVariants = cva(
  'box-border inline-flex items-center gap-1 whitespace-nowrap rounded-pill border-0 bg-surface-strong px-3 py-1 text-caption-strong',
  {
    variants: {
      variant: {
        ok: 'text-ok',
        attention: 'text-attention',
        danger: 'text-danger',
        info: 'text-info',
        neutral: 'text-neutral',
      },
    },
    defaultVariants: { variant: 'neutral' },
  },
);

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(function Badge({ className, variant, ...props }, ref) {
  return <span ref={ref} className={cn(badgeVariants({ variant }), className)} {...props} />;
});
