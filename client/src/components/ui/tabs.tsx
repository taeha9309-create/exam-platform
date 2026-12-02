import * as TabsPrimitive from '@radix-ui/react-tabs';
import { forwardRef, type ComponentPropsWithoutRef, type ElementRef } from 'react';
import { cn } from '@/lib/cn';

export const Tabs = TabsPrimitive.Root;

export const TabsList = forwardRef<ElementRef<typeof TabsPrimitive.List>, ComponentPropsWithoutRef<typeof TabsPrimitive.List>>(
  function TabsList({ className, ...props }, ref) {
    return <TabsPrimitive.List ref={ref} className={cn('inline-flex items-center gap-1 rounded-pill bg-surface-strong p-1', className)} {...props} />;
  },
);

// 알약형 탭: 선택된 탭은 흰 알약 + 굵은 글씨로 구분한다(색에만 기대지 않는다).
export const TabsTrigger = forwardRef<ElementRef<typeof TabsPrimitive.Trigger>, ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>>(
  function TabsTrigger({ className, ...props }, ref) {
    return (
      <TabsPrimitive.Trigger
        ref={ref}
        className={cn(
          'box-border cursor-pointer rounded-pill border-0 bg-transparent px-4 py-2 font-[inherit] text-nav text-body hover:text-ink focus-visible:outline-2 focus-visible:outline-primary data-[state=active]:bg-canvas data-[state=active]:font-semibold data-[state=active]:text-ink',
          className,
        )}
        {...props}
      />
    );
  },
);

export const TabsContent = forwardRef<ElementRef<typeof TabsPrimitive.Content>, ComponentPropsWithoutRef<typeof TabsPrimitive.Content>>(
  function TabsContent({ className, ...props }, ref) {
    return <TabsPrimitive.Content ref={ref} className={cn('pt-4 focus-visible:outline-2 focus-visible:outline-primary', className)} {...props} />;
  },
);
