import * as React from 'react';
import { Skeleton, SkeletonTableRows } from '@/components/ui/Skeleton';

export default function ClientsLoading() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Loading clients">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-10 w-36" rounded="md" />
          <Skeleton className="h-4 w-60" rounded="pill" />
        </div>
        <Skeleton className="h-10 w-32" rounded="pill" />
      </div>

      {/* Search */}
      <div>
        <Skeleton className="h-11 w-full sm:w-80" rounded="input" />
      </div>

      {/* 6 Table Rows */}
      <SkeletonTableRows rows={6} />
    </div>
  );
}
