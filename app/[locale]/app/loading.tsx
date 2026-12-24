import * as React from 'react';
import {
  Skeleton,
  SkeletonCard,
  SkeletonTableRows,
} from '@/components/ui/Skeleton';

export default function AppLoading() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Loading">
      {/* Page header */}
      <div className="space-y-2.5">
        <Skeleton className="h-9 w-52 sm:h-10 sm:w-64" rounded="md" />
        <Skeleton className="h-4 w-64 sm:w-80" rounded="pill" />
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>

      {/* Main list content */}
      <SkeletonTableRows rows={5} />
    </div>
  );
}
