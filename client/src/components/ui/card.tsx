import { cva, type VariantProps } from 'class-variance-authority';
import { forwardRef, type HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

// 카드: 기본은 radius 24 + 1px hairline + 패딩 32(feature-card). compact는 radius 16 + 패딩 20(제품 화면 목록용).
// 그림자는 없다(호버 카드만 쓰는 쪽에서 shadow-soft를 얹는다).
export const cardVariants = cva('box-border border border-hairline bg-canvas text-ink', {
  variants: {
    variant: {
      default: 'rounded-xl p-8',
      compact: 'rounded-lg p-5',
    },
  },
  defaultVariants: { variant: 'default' },
});

export interface CardProps extends HTMLAttributes<HTMLDivElement>, VariantProps<typeof cardVariants> {}

export const Card = forwardRef<HTMLDivElement, CardProps>(function Card({ className, variant, ...props }, ref) {
  return <div ref={ref} className={cn(cardVariants({ variant }), className)} {...props} />;
});

// 본문 패딩은 Card가 갖는다. 헤더·내용은 간격만 정한다.
export const CardHeader = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(function CardHeader({ className, ...props }, ref) {
  return <div ref={ref} className={cn('flex flex-col gap-1 pb-3', className)} {...props} />;
});

export const CardTitle = forwardRef<HTMLHeadingElement, HTMLAttributes<HTMLHeadingElement>>(function CardTitle({ className, ...props }, ref) {
  return <h3 ref={ref} className={cn('m-0 text-title-md', className)} {...props} />;
});

export const CardContent = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(function CardContent({ className, ...props }, ref) {
  return <div ref={ref} className={cn('text-body-sm text-body', className)} {...props} />;
});
