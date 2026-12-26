import * as React from 'react';
import { Skeleton } from '@/components/ui/Skeleton';

export default function InvoiceDetailLoading() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Loading invoice">
      {/* Back link & Header */}
      <div className="space-y-3">
        <Skeleton className="h-4 w-24" rounded="pill" />
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2.5">
            <div className="flex items-center gap-3">
              <Skeleton className="h-10 w-52 sm:h-11 sm:w-64" rounded="md" />
              <Skeleton className="h-6 w-20" rounded="pill" />
            </div>
            <Skeleton className="h-4 w-64" rounded="pill" />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Skeleton className="h-9 w-28" rounded="pill" />
            <Skeleton className="h-9 w-28" rounded="pill" />
            <Skeleton className="h-9 w-24" rounded="pill" />
            <Skeleton className="h-9 w-9" rounded="pill" />
          </div>
        </div>
      </div>

      {/* Main 8/4 Split: Invoice Document + Side Panel */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left 8 Cols: A4 Paper Sheet */}
        <div className="space-y-7 rounded-[20px] border border-[#ececec] bg-white p-8 shadow-[var(--shadow-subtle-3)] lg:col-span-8">
          <div className="flex items-start justify-between border-b border-[#ececec] pb-7">
            <div className="flex items-start gap-4">
              <Skeleton className="h-12 w-12" rounded="md" />
              <div className="space-y-2">
                <Skeleton className="h-5 w-44" rounded="pill" />
                <Skeleton className="h-3.5 w-36" rounded="pill" />
                <Skeleton className="h-3.5 w-28" rounded="pill" />
              </div>
            </div>
            <div className="space-y-2">
              <Skeleton className="ml-auto h-10 w-32" rounded="md" />
              <Skeleton className="ml-auto h-4 w-28" rounded="pill" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="space-y-2">
                <Skeleton className="h-3.5 w-16" rounded="pill" />
                <Skeleton className="h-4 w-24" rounded="pill" />
              </div>
            ))}
          </div>

          <div className="space-y-3 pt-2">
            <Skeleton className="h-4 w-full" rounded="pill" />
            <Skeleton className="h-11 w-full" rounded="md" />
            <Skeleton className="h-11 w-full" rounded="md" />
            <Skeleton className="h-11 w-full" rounded="md" />
          </div>

          <div className="flex justify-end pt-2">
            <div className="w-72 space-y-2.5">
              <Skeleton className="h-4 w-full" rounded="pill" />
              <Skeleton className="h-4 w-full" rounded="pill" />
              <Skeleton className="h-12 w-full" rounded="input" />
            </div>
          </div>
        </div>

        {/* Right 4 Cols: Payments & Activity Timeline */}
        <div className="space-y-5 lg:col-span-4">
          <div className="space-y-4 rounded-[24px] bg-[#f2f2f3] p-6">
            <Skeleton className="h-5 w-32 bg-[#e6e6e8]" rounded="pill" />
            <Skeleton className="h-8 w-44 bg-[#e6e6e8]" rounded="md" />
            <Skeleton className="h-10 w-full bg-[#e6e6e8]" rounded="pill" />
          </div>

          <div className="space-y-4 rounded-[24px] bg-[#f2f2f3] p-6">
            <Skeleton className="h-5 w-28 bg-[#e6e6e8]" rounded="pill" />
            <div className="space-y-3.5">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-center justify-between gap-3">
                  <Skeleton className="h-4 w-36 bg-[#e6e6e8]" rounded="pill" />
                  <Skeleton className="h-3.5 w-16 bg-[#e6e6e8]" rounded="pill" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
