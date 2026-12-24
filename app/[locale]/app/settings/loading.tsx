import * as React from 'react';
import { Skeleton } from '@/components/ui/Skeleton';

export default function SettingsLoading() {
  return (
    <div className="space-y-8" aria-busy="true" aria-label="Loading settings">
      {/* Header */}
      <div className="space-y-2">
        <Skeleton className="h-10 w-40" rounded="md" />
        <Skeleton className="h-4 w-72" rounded="pill" />
      </div>

      {/* 5 Pill Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <Skeleton className="h-9 w-32" rounded="pill" />
        <Skeleton className="h-9 w-32" rounded="pill" />
        <Skeleton className="h-9 w-28" rounded="pill" />
        <Skeleton className="h-9 w-26" rounded="pill" />
        <Skeleton className="h-9 w-24" rounded="pill" />
      </div>

      {/* Neutral Mist Form Card */}
      <div className="rounded-[24px] bg-[#f2f2f3] p-6 sm:p-8 space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-6 w-44 bg-[#e6e6e8]" rounded="md" />
          <Skeleton className="h-4 w-72 bg-[#e6e6e8]" rounded="pill" />
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="space-y-2">
              <Skeleton className="h-3.5 w-24 bg-[#e6e6e8]" rounded="pill" />
              <Skeleton className="h-11 w-full bg-white/80" rounded="input" />
            </div>
          ))}
        </div>

        <div className="pt-2">
          <Skeleton className="h-10 w-32 bg-[#e6e6e8]" rounded="pill" />
        </div>
      </div>
    </div>
  );
}
