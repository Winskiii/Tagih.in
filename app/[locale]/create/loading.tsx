import * as React from 'react';
import { Skeleton } from '@/components/ui/Skeleton';

export default function CreateGuestInvoiceLoading() {
  return (
    <div
      className="min-h-screen bg-white"
      aria-busy="true"
      aria-label="Loading invoice creator"
    >
      {/* Marketing Nav placeholder */}
      <div className="border-b border-[#ececec]">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-4 sm:h-20 sm:px-6 lg:px-10">
          <Skeleton className="h-7 w-28" rounded="pill" />
          <div className="hidden items-center gap-6 md:flex">
            <Skeleton className="h-4 w-16" rounded="pill" />
            <Skeleton className="h-4 w-16" rounded="pill" />
            <Skeleton className="h-4 w-20" rounded="pill" />
          </div>
          <div className="flex items-center gap-3">
            <Skeleton className="h-9 w-20" rounded="pill" />
            <Skeleton className="h-10 w-28" rounded="pill" />
          </div>
        </div>
      </div>

      {/* Main Split Builder Skeleton */}
      <div className="mx-auto max-w-[1320px] px-4 pb-20 pt-8 sm:px-6 md:pt-12 lg:px-10">
        {/* Editorial Header */}
        <div className="flex flex-col gap-5 border-b border-[#ececec] pb-7 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-3">
            <Skeleton className="h-4 w-56" rounded="pill" />
            <Skeleton className="h-10 w-72 sm:h-12 sm:w-96" rounded="md" />
            <Skeleton className="h-4 w-80 max-w-full" rounded="pill" />
          </div>
          <div className="flex items-center gap-2.5">
            <Skeleton className="h-9 w-28" rounded="pill" />
            <Skeleton className="h-9 w-28" rounded="pill" />
          </div>
        </div>

        {/* 55/45 Split */}
        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,55fr)_minmax(0,45fr)] lg:items-start">
          {/* Left Form Cards */}
          <div className="space-y-5">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="space-y-4 rounded-[24px] bg-[#f2f2f3] p-5 sm:p-6"
              >
                <Skeleton className="h-5 w-40 bg-[#e6e6e8]" rounded="pill" />
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <Skeleton className="h-12 w-full bg-[#e6e6e8]" rounded="input" />
                  <Skeleton className="h-12 w-full bg-[#e6e6e8]" rounded="input" />
                  <Skeleton
                    className="h-12 w-full bg-[#e6e6e8] sm:col-span-2"
                    rounded="input"
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Right Sticky A4 Paper Preview */}
          <div className="hidden lg:block">
            <div className="mb-3 flex items-center justify-between px-1">
              <Skeleton className="h-4 w-28" rounded="pill" />
              <Skeleton className="h-4 w-24" rounded="pill" />
            </div>
            <div className="space-y-6 rounded-[20px] border border-[#ececec] bg-white p-8 shadow-[var(--shadow-subtle-3)]">
              <div className="flex items-start justify-between border-b border-[#ececec] pb-6">
                <div className="flex items-start gap-3">
                  <Skeleton className="h-12 w-12" rounded="md" />
                  <div className="space-y-2">
                    <Skeleton className="h-5 w-36" rounded="pill" />
                    <Skeleton className="h-3.5 w-28" rounded="pill" />
                  </div>
                </div>
                <div className="space-y-2 text-right">
                  <Skeleton className="ml-auto h-9 w-28" rounded="md" />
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
                <Skeleton className="h-10 w-full" rounded="md" />
                <Skeleton className="h-10 w-full" rounded="md" />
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
    </div>
  );
}
