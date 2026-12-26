import * as React from 'react';
import { Skeleton } from '@/components/ui/Skeleton';

export default function NewInvoiceLoading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading invoice editor">
      {/* Top Editor Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2.5">
          <Skeleton className="h-4 w-24" rounded="pill" />
          <Skeleton className="h-10 w-52 sm:h-12 sm:w-64" rounded="md" />
        </div>
        <div className="hidden items-center gap-3 lg:flex">
          <Skeleton className="h-11 w-28" rounded="pill" />
          <Skeleton className="h-11 w-36" rounded="pill" />
        </div>
      </div>

      {/* 12-Col Split Workspace (5 form / 7 live preview) */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left 5 Cols: Editor Cards */}
        <div className="space-y-5 lg:col-span-5">
          <div className="space-y-3 rounded-[24px] bg-[#f2f2f3] p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <Skeleton className="h-5 w-20 bg-[#e6e6e8]" rounded="pill" />
              <Skeleton className="h-4 w-24 bg-[#e6e6e8]" rounded="pill" />
            </div>
            <Skeleton className="h-12 w-full bg-[#e6e6e8]" rounded="input" />
          </div>

          <div className="space-y-4 rounded-[24px] bg-[#f2f2f3] p-5 sm:p-6">
            <Skeleton className="h-5 w-28 bg-[#e6e6e8]" rounded="pill" />
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <Skeleton className="h-12 w-full bg-[#e6e6e8]" rounded="input" />
              <Skeleton className="h-12 w-full bg-[#e6e6e8]" rounded="input" />
              <Skeleton className="h-12 w-full bg-[#e6e6e8]" rounded="input" />
              <Skeleton className="h-12 w-full bg-[#e6e6e8]" rounded="input" />
            </div>
          </div>

          <div className="space-y-3 rounded-[24px] bg-[#f2f2f3] p-5 sm:p-6">
            <Skeleton className="h-5 w-28 bg-[#e6e6e8]" rounded="pill" />
            <Skeleton className="h-24 w-full bg-[#e6e6e8]" rounded="input" />
            <Skeleton className="h-9 w-32 bg-[#e6e6e8]" rounded="pill" />
          </div>
        </div>

        {/* Right 7 Cols: Live A4 Document Preview */}
        <div className="hidden lg:col-span-7 lg:block">
          <div className="space-y-6 rounded-[20px] border border-[#ececec] bg-white p-8 shadow-[var(--shadow-subtle-3)]">
            <div className="flex items-start justify-between border-b border-[#ececec] pb-6">
              <div className="flex items-start gap-3">
                <Skeleton className="h-12 w-12" rounded="md" />
                <div className="space-y-2">
                  <Skeleton className="h-5 w-40" rounded="pill" />
                  <Skeleton className="h-3.5 w-32" rounded="pill" />
                </div>
              </div>
              <div className="space-y-2">
                <Skeleton className="ml-auto h-10 w-32" rounded="md" />
                <Skeleton className="ml-auto h-3.5 w-24" rounded="pill" />
              </div>
            </div>

            <div className="grid grid-cols-4 gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="space-y-2">
                  <Skeleton className="h-3 w-16" rounded="pill" />
                  <Skeleton className="h-4 w-24" rounded="pill" />
                </div>
              ))}
            </div>

            <div className="space-y-3 pt-4">
              <Skeleton className="h-4 w-full" rounded="pill" />
              <Skeleton className="h-12 w-full" rounded="md" />
              <Skeleton className="h-12 w-full" rounded="md" />
            </div>

            <div className="flex justify-end pt-4">
              <div className="w-64 space-y-2.5">
                <Skeleton className="h-4 w-full" rounded="pill" />
                <Skeleton className="h-4 w-full" rounded="pill" />
                <Skeleton className="h-12 w-full" rounded="input" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
