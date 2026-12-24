import * as React from 'react';
import { cn } from '@/lib/utils';

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  rounded?: 'md' | 'input' | 'card' | 'pill';
}

const radiusMap = {
  md: 'rounded-[12px]',
  input: 'rounded-[16px]',
  card: 'rounded-[24px]',
  pill: 'rounded-full',
};

export function Skeleton({
  className,
  rounded = 'md',
  ...props
}: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'animate-pulse bg-[#f2f2f3]',
        radiusMap[rounded],
        className
      )}
      {...props}
    />
  );
}

export function SkeletonCard({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn('rounded-[24px] bg-[#f2f2f3] p-6 space-y-3', className)}
    >
      <div className="h-4 w-24 animate-pulse rounded-full bg-[#e6e6e8]" />
      <div className="h-7 w-40 animate-pulse rounded-[12px] bg-[#e6e6e8]" />
      <div className="h-4 w-32 animate-pulse rounded-full bg-[#e6e6e8]" />
    </div>
  );
}

export function SkeletonTableRows({ rows = 5 }: { rows?: number }) {
  return (
    <div aria-hidden="true" className="divide-y divide-[#ececec]">
      {Array.from({ length: rows }).map((_, idx) => (
        <div key={idx} className="flex items-center justify-between gap-4 py-4">
          <div className="flex items-center gap-3">
            <Skeleton className="h-9 w-9" rounded="pill" />
            <div className="space-y-2">
              <Skeleton className="h-4 w-36" rounded="pill" />
              <Skeleton className="h-3 w-24" rounded="pill" />
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Skeleton className="h-4 w-24" rounded="pill" />
            <Skeleton className="h-6 w-16" rounded="pill" />
          </div>
        </div>
      ))}
    </div>
  );
}
