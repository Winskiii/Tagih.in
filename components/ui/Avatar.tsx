import * as React from 'react';
import { cn } from '@/lib/utils';

export type AvatarTint = 'mist' | 'peach' | 'ink';
export type AvatarSize = 'sm' | 'md' | 'lg';

export interface AvatarProps extends React.HTMLAttributes<HTMLDivElement> {
  initials: string;
  tint?: AvatarTint;
  size?: AvatarSize;
  cursorMotif?: boolean;
}

const tintClasses: Record<AvatarTint, string> = {
  mist: 'bg-[#f2f2f3] text-[#17191c]',
  peach: 'bg-[#fbe1d1] text-[#5d2a1a]',
  ink: 'bg-[#17191c] text-white',
};

const sizeClasses: Record<AvatarSize, string> = {
  sm: 'h-8 w-8 text-[12px]',
  md: 'h-10 w-10 text-[14px]',
  lg: 'h-12 w-12 text-[16px]',
};

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'TG';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function Avatar({
  initials,
  tint = 'mist',
  size = 'md',
  cursorMotif = false,
  className,
  ...props
}: AvatarProps) {
  return (
    <div
      className={cn('relative inline-flex shrink-0 items-center justify-center', className)}
      {...props}
    >
      <span
        className={cn(
          'inline-flex items-center justify-center rounded-full font-medium leading-none select-none',
          tintClasses[tint],
          sizeClasses[size]
        )}
      >
        {initials.slice(0, 2).toUpperCase()}
      </span>
      {cursorMotif && (
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          className="absolute -bottom-1.5 -right-1.5 h-4 w-4 text-[#17191c] drop-shadow-[0_1px_1px_rgba(255,255,255,0.9)]"
          fill="currentColor"
        >
          <path d="M2.5 1.8L13.6 7.4L8.6 9.1L6.7 14.1L2.5 1.8Z" />
        </svg>
      )}
    </div>
  );
}
