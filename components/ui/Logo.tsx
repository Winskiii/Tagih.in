import * as React from 'react';
import { cn } from '@/lib/utils';

export interface LogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

const sizeClasses = {
  sm: { text: 'text-[22px]', icon: 'h-6 w-6 rounded-[7px]', gap: 'gap-2' },
  md: { text: 'text-[26px]', icon: 'h-7 w-7 rounded-[8px]', gap: 'gap-2.5' },
  lg: { text: 'text-[34px]', icon: 'h-9 w-9 rounded-[10px]', gap: 'gap-3' },
};

export function Logo({ className, size = 'md' }: LogoProps) {
  const s = sizeClasses[size];
  return (
    <span
      className={cn(
        'font-serif-display inline-flex items-center font-normal leading-none tracking-[-0.02em] text-[#17191c] select-none',
        s.gap,
        s.text,
        className
      )}
    >
      <span
        className={cn(
          'inline-flex shrink-0 items-center justify-center overflow-hidden bg-white',
          s.icon
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/logo.png"
          alt="Tagihin logo"
          className="h-full w-full scale-[1.42] object-cover"
        />
      </span>
      <span>Tagihin</span>
    </span>
  );
}

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-[8px] bg-white select-none',
        className
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo.png"
        alt="Tagihin logo"
        className="h-full w-full scale-[1.42] object-cover"
      />
    </span>
  );
}
