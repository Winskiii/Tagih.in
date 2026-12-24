'use client';

import * as React from 'react';
import * as TabsPrimitive from '@radix-ui/react-tabs';
import { cn } from '@/lib/utils';

export const Tabs = TabsPrimitive.Root;

export const TabsList = React.forwardRef<
  React.ComponentRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.List
    ref={ref}
    className={cn(
      'inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full bg-[#f2f2f3] p-1',
      className
    )}
    {...props}
  />
));
TabsList.displayName = TabsPrimitive.List.displayName;

export const TabsTrigger = React.forwardRef<
  React.ComponentRef<typeof TabsPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Trigger
    ref={ref}
    className={cn(
      'inline-flex h-9 items-center justify-center gap-1.5 rounded-full px-4 text-[14px] font-normal whitespace-nowrap text-[#777b86] transition-all duration-150 cursor-pointer hover:text-[#17191c] data-[state=active]:bg-white data-[state=active]:text-[#17191c] data-[state=active]:font-[450] data-[state=active]:shadow-[var(--shadow-subtle)]',
      className
    )}
    {...props}
  />
));
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName;

export const TabsContent = React.forwardRef<
  React.ComponentRef<typeof TabsPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Content
    ref={ref}
    className={cn('mt-6 focus:outline-none', className)}
    {...props}
  />
));
TabsContent.displayName = TabsPrimitive.Content.displayName;

export interface SegmentedTabItem<T extends string = string> {
  value: T;
  label: string;
  count?: number;
}

export interface SegmentedTabsProps<T extends string = string> {
  value: T;
  onChange: (value: T) => void;
  items: SegmentedTabItem<T>[];
  className?: string;
}

export function SegmentedTabs<T extends string = string>({
  value,
  onChange,
  items,
  className,
}: SegmentedTabsProps<T>) {
  return (
    <div
      role="tablist"
      className={cn(
        'inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full bg-[#f2f2f3] p-1',
        className
      )}
    >
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.value)}
            className={cn(
              'inline-flex h-9 items-center justify-center gap-1.5 rounded-full px-4 text-[14px] whitespace-nowrap transition-all duration-150 cursor-pointer',
              active
                ? 'bg-white text-[#17191c] font-[450] shadow-[var(--shadow-subtle)]'
                : 'text-[#777b86] hover:text-[#17191c]'
            )}
          >
            <span>{item.label}</span>
            {typeof item.count === 'number' && (
              <span
                className={cn(
                  'tabular-nums text-[12px]',
                  active ? 'text-[#777b86]' : 'text-[#979799]'
                )}
              >
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
