import { forwardRef, type InputHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export type InputProps = InputHTMLAttributes<HTMLInputElement>;

// 폼 입력: 높이 48px, 반경 12px, 1px hairline. 포커스하면 2px 파랑 테두리(테두리 자체를 2px로 바꿔 흔들림 없이 box-shadow로 겹친다).
export const FIELD_FOCUS = 'focus:border-primary focus:shadow-[0_0_0_1px_var(--color-primary)] focus:outline-none';

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input({ className, ...props }, ref) {
  return (
    <input
      ref={ref}
      className={cn(
        'box-border h-12 w-full rounded-md border border-hairline bg-canvas px-4 font-[inherit] text-body-md text-ink placeholder:text-muted disabled:cursor-not-allowed disabled:bg-surface-soft disabled:text-muted-soft',
        FIELD_FOCUS,
        className,
      )}
      {...props}
    />
  );
});
