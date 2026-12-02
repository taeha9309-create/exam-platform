import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

// shadcn/ui Button을 복사해 프로젝트 토큰에 맞춘 것이다.
// preflight(리셋)를 쓰지 않으므로 브라우저 기본 버튼 스타일(border·배경·글꼴)을 직접 지운다.
export const buttonVariants = cva(
  'box-border inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-button border-0 bg-transparent font-[inherit] font-medium leading-none transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50',
  {
    variants: {
      variant: {
        default: 'bg-accent text-white hover:bg-accent/90',
        secondary: 'border border-border bg-surface text-fg hover:bg-surface-muted',
        destructive: 'bg-danger text-white hover:bg-danger/90',
        ghost: 'bg-transparent text-fg hover:bg-surface-muted',
      },
      size: {
        sm: 'h-8 px-3 text-sm',
        md: 'h-10 px-4 text-base',
      },
    },
    defaultVariants: { variant: 'default', size: 'md' },
  },
);

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  /** true이면 자식 요소(예: 링크)에 버튼 스타일만 입힌다. */
  asChild?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant, size, asChild = false, type, ...props },
  ref,
) {
  const Comp = asChild ? Slot : 'button';
  // 폼 안에서 실수로 제출되지 않도록 기본 type은 button이다(asChild일 때는 자식 요소 속성을 건드리지 않는다).
  const typeProps = asChild ? {} : { type: type ?? 'button' };
  return <Comp ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...typeProps} {...props} />;
});
