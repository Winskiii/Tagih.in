import * as React from 'react';
import { Skeleton, SkeletonTableRows } from '@/components/ui/Skeleton';

export default function InvoicesLoading() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Loading invoices">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-10 w-44" rounded="md" />
          <Skeleton className="h-4 w-64" rounded="pill" />
        </div>
        <Skeleton className="h-10 w-36" rounded="pill" />
      </div>

      {/* Status Filter Tabs + Search */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Skeleton className="h-9 w-16" rounded="pill" />
          <Skeleton className="h-9 w-20" rounded="pill" />
          <Skeleton className="h-9 w-20" rounded="pill" />
          <Skeleton className="h-9 w-18" rounded="pill" />
          <Skeleton className="h-9 w-24" rounded="pill" />
        </div>
        <Skeleton className="h-11 w-full sm:w-64" rounded="input" />
      </div>

      {/* 6 Table Rows */}
      <SkeletonTableRows rows={6} />
    </div>
  );
}
