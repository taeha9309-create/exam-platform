import * as ToastPrimitive from '@radix-ui/react-toast';
import { X } from 'lucide-react';
import { forwardRef, type ComponentPropsWithoutRef, type ElementRef } from 'react';
import { createPortal } from 'react-dom';
import { t } from '@/copy/ko';
import { cn } from '@/lib/cn';

// Radix Toast는 영어 기본 라벨("Notifications (F8)", "Notification")을 DOM에 내므로 ko.ts 문구로 바꾼다.
export function ToastProvider(props: ComponentPropsWithoutRef<typeof ToastPrimitive.Provider>) {
  return <ToastPrimitive.Provider label={t.ui.notifications} {...props} />;
}

/**
 * 알림 영역. document.body로 포털해 앱 트리 어디에 두어도 documentElement 전체화면 상태에서 보인다.
 * (Radix는 토스트를 이 Viewport 안에 렌더한다.)
 */
export const ToastViewport = forwardRef<ElementRef<typeof ToastPrimitive.Viewport>, ComponentPropsWithoutRef<typeof ToastPrimitive.Viewport>>(
  function ToastViewport({ className, ...props }, ref) {
    return createPortal(
      <ToastPrimitive.Viewport
        ref={ref}
        // {hotkey} 자리표시자를 쓰지 않는다: 단축키 안내(F8)가 영어 기본 문구로 남지 않게 한다.
        label={t.ui.notifications}
        className={cn('fixed bottom-4 right-4 z-[100] m-0 flex max-h-screen w-96 max-w-[calc(100vw-2rem)] list-none flex-col gap-2 p-0', className)}
        {...props}
      />,
      document.body,
    );
  },
);

export const Toast = forwardRef<ElementRef<typeof ToastPrimitive.Root>, ComponentPropsWithoutRef<typeof ToastPrimitive.Root>>(function Toast(
  { className, children, ...props },
  ref,
) {
  return (
    <ToastPrimitive.Root
      ref={ref}
      className={cn('relative box-border flex flex-col gap-1 rounded-card border border-border bg-surface p-4 pr-10 text-fg shadow-lg', className)}
      {...props}
    >
      {children}
      <ToastPrimitive.Close
        aria-label={t.ui.dismissNotification}
        className="absolute right-2 top-2 inline-flex size-7 cursor-pointer items-center justify-center rounded-button border-0 bg-transparent p-0 text-fg-muted hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-accent"
      >
        <X aria-hidden="true" size={16} />
      </ToastPrimitive.Close>
    </ToastPrimitive.Root>
  );
});

export const ToastTitle = forwardRef<ElementRef<typeof ToastPrimitive.Title>, ComponentPropsWithoutRef<typeof ToastPrimitive.Title>>(
  function ToastTitle({ className, ...props }, ref) {
    return <ToastPrimitive.Title ref={ref} className={cn('text-sm font-semibold', className)} {...props} />;
  },
);

export const ToastDescription = forwardRef<
  ElementRef<typeof ToastPrimitive.Description>,
  ComponentPropsWithoutRef<typeof ToastPrimitive.Description>
>(function ToastDescription({ className, ...props }, ref) {
  return <ToastPrimitive.Description ref={ref} className={cn('text-sm text-fg-muted', className)} {...props} />;
});
