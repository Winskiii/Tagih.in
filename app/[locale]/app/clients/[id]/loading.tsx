import * as React from 'react';
import {
  Skeleton,
  SkeletonCard,
  SkeletonTableRows,
} from '@/components/ui/Skeleton';

export default function ClientDetailLoading() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Loading client">
      {/* Back link + Header */}
      <div className="space-y-3">
        <Skeleton className="h-4 w-20" rounded="pill" />
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2">
            <Skeleton className="h-10 w-56 sm:h-11 sm:w-72" rounded="md" />
            <Skeleton className="h-4 w-36" rounded="pill" />
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Skeleton className="h-9 w-20" rounded="pill" />
            <Skeleton className="h-9 w-24" rounded="pill" />
            <Skeleton className="h-9 w-40" rounded="pill" />
          </div>
        </div>
      </div>

      {/* 3 KPI Artifact Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>

      {/* 4/8 Split: Contact Details Card + Invoices List */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        <div className="space-y-4 rounded-[24px] bg-[#f2f2f3] p-5 sm:p-6 lg:col-span-4">
          <Skeleton className="h-5 w-32 bg-[#e6e6e8]" rounded="pill" />
          <div className="space-y-3.5 pt-1">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="space-y-1.5">
                <Skeleton className="h-3 w-16 bg-[#e6e6e8]" rounded="pill" />
                <Skeleton className="h-4 w-44 bg-[#e6e6e8]" rounded="pill" />
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4 lg:col-span-8">
          <Skeleton className="h-6 w-32" rounded="pill" />
          <SkeletonTableRows rows={5} />
        </div>
      </div>
    </div>
  );
}
