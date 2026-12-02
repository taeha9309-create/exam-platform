import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

// shadcn/ui Button을 복사해 "공정시험" 디자인 시스템에 맞춘 것이다. 모든 버튼은 알약(pill)이다.
// preflight(리셋)를 쓰지 않으므로 브라우저 기본 버튼 스타일(border·배경·글꼴)을 직접 지운다.
// 빨강·초록은 버튼 배경에 쓰지 않는다: 위험 조치(destructive)는 연회색 알약 + 빨간 글자다.
export const buttonVariants = cva(
  'box-border inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-pill border-0 bg-transparent font-[inherit] text-button font-semibold no-underline transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed',
  {
    variants: {
      variant: {
        // 주요 CTA: 파랑 알약
        default: 'bg-primary text-on-primary hover:bg-primary-active active:bg-primary-active disabled:bg-primary-disabled disabled:text-on-primary',
        // 보조: 연회색 알약 + 잉크 글자
        secondary: 'bg-surface-strong text-ink hover:bg-hairline active:bg-hairline disabled:text-muted-soft',
        // 윤곽만
        outline: 'border border-hairline bg-canvas text-ink hover:bg-surface-soft active:bg-surface-strong disabled:text-muted-soft',
        // 투명 + 파랑 글자(tertiary-text)
        ghost: 'bg-transparent text-primary hover:bg-surface-soft active:bg-surface-strong disabled:text-muted-soft',
        tertiary: 'bg-transparent text-primary hover:bg-surface-soft active:bg-surface-strong disabled:text-muted-soft',
        // 위험 조치: 빨강 배경 금지 → 연회색 알약 + 빨간 글자(확인 단계는 쓰는 쪽이 둔다)
        destructive: 'bg-surface-strong text-semantic-down hover:bg-hairline active:bg-hairline disabled:text-muted-soft',
      },
      size: {
        sm: 'h-9 px-4 text-nav',
        md: 'h-11 px-5',
        lg: 'h-14 px-8',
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
