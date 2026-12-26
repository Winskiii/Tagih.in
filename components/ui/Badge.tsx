import * as React from 'react';
import { cn } from '@/lib/utils';
import type { DisplayInvoiceStatus } from '@/lib/types';

export type BadgeVariant = 'neutral' | 'ink' | 'outline' | 'peach' | 'dashed';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const badgeVariants: Record<BadgeVariant, string> = {
  neutral: 'bg-[#f2f2f3] text-[#17191c] border border-transparent',
  ink: 'bg-[#17191c] text-white border border-transparent',
  outline: 'bg-transparent text-[#17191c] border border-[#17191c]',
  peach: 'bg-[#fbe1d1] text-[#5d2a1a] border border-transparent',
  dashed: 'bg-transparent text-[#6b6f7a] border border-dashed border-[#979799]',
};

export function Badge({
  className,
  variant = 'neutral',
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex h-[26px] items-center gap-1.5 rounded-full px-2.5 text-[13px] font-[450] leading-none whitespace-nowrap transition-opacity duration-200',
        badgeVariants[variant],
        className
      )}
      {...props}
    />
  );
}

const statusClasses: Record<DisplayInvoiceStatus, string> = {
  draft: 'bg-transparent text-[#6b6f7a] border border-dashed border-[#979799]',
  sent: 'bg-transparent text-[#17191c] border border-[#17191c]',
  viewed: 'bg-[#f2f2f3] text-[#17191c] border border-transparent',
  partially_paid: 'bg-[#f2f2f3] text-[#17191c] border border-transparent',
  paid: 'steep-paid-badge bg-[#dcfce7] text-[#15803d] border border-[#86efac]',
  overdue: 'bg-[#fbe1d1] text-[#5d2a1a] border border-transparent',
  void: 'bg-transparent text-[#a3a6af] border border-transparent line-through',
};

const defaultStatusLabels: Record<DisplayInvoiceStatus, string> = {
  draft: 'Draft',
  sent: 'Sent',
  viewed: 'Viewed',
  partially_paid: 'Partially paid',
  paid: 'Paid',
  overdue: 'Overdue',
  void: 'Void',
};

export interface StatusBadgeProps
  extends React.HTMLAttributes<HTMLSpanElement> {
  status: DisplayInvoiceStatus;
  label?: string;
}

export function StatusBadge({
  status,
  label,
  className,
  ...props
}: StatusBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex h-[26px] items-center gap-1.5 rounded-full px-2.5 text-[13px] font-[450] leading-none whitespace-nowrap transition-all duration-200',
        statusClasses[status],
        className
      )}
      {...props}
    >
      {status === 'partially_paid' && (
        <span aria-hidden="true" className="text-[12px] leading-none">
          ◐
        </span>
      )}
      {label ?? defaultStatusLabels[status]}
    </span>
  );
}
