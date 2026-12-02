import { forwardRef, type TextareaHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';
import { FIELD_FOCUS } from './input';

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement>;

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea({ className, ...props }, ref) {
  return (
    <textarea
      ref={ref}
      className={cn(
        'box-border min-h-24 w-full rounded-md border border-hairline bg-canvas px-4 py-3 font-[inherit] text-body-md text-ink placeholder:text-muted disabled:cursor-not-allowed disabled:bg-surface-soft disabled:text-muted-soft',
        FIELD_FOCUS,
        className,
      )}
      {...props}
    />
  );
});
