import * as React from 'react';
import { cn } from '@/lib/utils';

export type CardVariant = 'neutral' | 'peach' | 'artifact' | 'paper' | 'small';
export type CardPadding = 'none' | 'sm' | 'md' | 'lg' | 'xl';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  padding?: CardPadding;
}

const variantClasses: Record<CardVariant, string> = {
  neutral: 'bg-[#f2f2f3] text-[#17191c] rounded-[24px]',
  peach: 'bg-[#fbe1d1] text-[#5d2a1a] rounded-[24px]',
  artifact:
    'bg-white text-[#17191c] rounded-[20px] shadow-[var(--shadow-subtle-3)]',
  paper: 'bg-white text-[#17191c] rounded-[24px] border border-[#ececec]',
  small: 'bg-[#f2f2f3] text-[#17191c] rounded-[16px]',
};

const paddingClasses: Record<CardPadding, string> = {
  none: 'p-0',
  sm: 'p-4',
  md: 'p-5 sm:p-6',
  lg: 'p-6 sm:p-8',
  xl: 'p-8 sm:p-10',
};

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, variant = 'neutral', padding = 'md', ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          variantClasses[variant],
          paddingClasses[padding],
          className
        )}
        {...props}
      />
    );
  }
);

Card.displayName = 'Card';

export function CategoryTag({
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        'inline-block text-[14px] font-normal leading-[1.4] text-[#979799]',
        className
      )}
      {...props}
    />
  );
}
