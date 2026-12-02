import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { forwardRef, type ComponentPropsWithoutRef, type ElementRef } from 'react';
import { t } from '@/copy/ko';
import { cn } from '@/lib/cn';
import { DialogDescription, DialogOverlay, DialogTitle } from './dialog';

// 우측 패널. Radix Dialog 기반이라 포커스 트랩·Escape·포커스 복귀·body 포털 동작은 Dialog와 같다.
export const Sheet = DialogPrimitive.Root;
export const SheetTrigger = DialogPrimitive.Trigger;
export const SheetClose = DialogPrimitive.Close;
export const SheetTitle = DialogTitle;
export const SheetDescription = DialogDescription;

export interface SheetContentProps extends ComponentPropsWithoutRef<typeof DialogPrimitive.Content> {
  closeLabel?: string;
}

export const SheetContent = forwardRef<ElementRef<typeof DialogPrimitive.Content>, SheetContentProps>(function SheetContent(
  { className, children, closeLabel = t.ui.close, ...props },
  ref,
) {
  return (
    <DialogPrimitive.Portal>
      <DialogOverlay />
      <DialogPrimitive.Content
        ref={ref}
        className={cn(
          'fixed right-0 top-0 z-50 box-border flex h-full w-[28rem] max-w-full flex-col gap-3 overflow-y-auto rounded-l-xl border-0 border-l border-hairline bg-canvas p-6 text-ink shadow-soft',
          className,
        )}
        {...props}
      >
        {children}
        <DialogPrimitive.Close
          aria-label={closeLabel}
          className="absolute right-4 top-4 inline-flex size-9 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent p-0 text-body hover:bg-surface-strong focus-visible:outline-2 focus-visible:outline-primary"
        >
          <X aria-hidden="true" size={18} />
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
});
