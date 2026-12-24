import * as React from 'react';
import {
  Skeleton,
  SkeletonCard,
  SkeletonTableRows,
} from '@/components/ui/Skeleton';

export default function DashboardLoading() {
  return (
    <div className="space-y-10" aria-busy="true" aria-label="Loading dashboard">
      {/* Editorial Greeting Header */}
      <div className="space-y-2.5">
        <Skeleton className="h-10 w-64 sm:h-12 sm:w-80" rounded="md" />
        <Skeleton className="h-4 w-48" rounded="pill" />
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>

      {/* 8/4 Revenue Chart & Top Clients Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left 8 cols: Revenue Chart */}
        <div className="rounded-[24px] bg-[#f2f2f3] p-6 lg:col-span-8 space-y-6">
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-2">
              <Skeleton className="h-4 w-32 bg-[#e6e6e8]" rounded="pill" />
              <Skeleton className="h-7 w-44 bg-[#e6e6e8]" rounded="md" />
            </div>
            <Skeleton className="h-6 w-20 bg-[#e6e6e8]" rounded="pill" />
          </div>
          <div className="flex h-48 items-end gap-3 pt-4 sm:gap-5">
            <Skeleton className="h-[45%] flex-1 bg-[#e6e6e8]" rounded="md" />
            <Skeleton className="h-[68%] flex-1 bg-[#e6e6e8]" rounded="md" />
            <Skeleton className="h-[52%] flex-1 bg-[#e6e6e8]" rounded="md" />
            <Skeleton className="h-[85%] flex-1 bg-[#e6e6e8]" rounded="md" />
            <Skeleton className="h-[62%] flex-1 bg-[#e6e6e8]" rounded="md" />
            <Skeleton className="h-[92%] flex-1 bg-[#e6e6e8]" rounded="md" />
          </div>
        </div>

        {/* Right 4 cols: Top Clients */}
        <div className="rounded-[24px] bg-[#f2f2f3] p-6 lg:col-span-4 space-y-4">
          <Skeleton className="h-5 w-28 bg-[#e6e6e8]" rounded="pill" />
          <div className="space-y-3.5 pt-1">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5">
                  <Skeleton className="h-8 w-8 bg-[#e6e6e8]" rounded="pill" />
                  <Skeleton className="h-4 w-28 bg-[#e6e6e8]" rounded="pill" />
                </div>
                <Skeleton className="h-4 w-16 bg-[#e6e6e8]" rounded="pill" />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Invoices */}
      <div className="space-y-4">
        <Skeleton className="h-6 w-40" rounded="pill" />
        <SkeletonTableRows rows={5} />
      </div>
    </div>
  );
}
