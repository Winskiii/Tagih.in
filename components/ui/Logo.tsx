import * as React from 'react';
import { cn } from '@/lib/utils';

export interface LogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

const sizeClasses = {
  sm: 'text-[22px]',
  md: 'text-[26px]',
  lg: 'text-[34px]',
};

export function Logo({ className, size = 'md' }: LogoProps) {
  return (
    <span
      className={cn(
        'font-serif-display inline-flex items-baseline font-normal leading-none tracking-[-0.02em] text-[#17191c] select-none',
        sizeClasses[size],
        className
      )}
    >
      Tagihi<em className="italic">n</em>
    </span>
  );
}

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'font-serif-display inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#17191c] text-[18px] italic font-normal leading-none text-white select-none',
        className
      )}
    >
      t
    </span>
  );
}
