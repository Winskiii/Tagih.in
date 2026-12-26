import * as React from 'react';
import { cn } from '@/lib/utils';

export type ButtonVariant =
  | 'primary'
  | 'ghost'
  | 'subtle'
  | 'link'
  | 'icon'
  | 'danger';

export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'rounded-full bg-[#17191c] text-white border border-transparent hover:bg-[#2a2d31] active:bg-[#17191c] disabled:bg-[#a3a6af] disabled:text-white disabled:cursor-not-allowed',
  ghost:
    'rounded-full bg-transparent text-[#17191c] border border-[#17191c] hover:bg-[#f2f2f3] active:bg-[#e7e7e9] disabled:border-[#a3a6af] disabled:text-[#a3a6af] disabled:hover:bg-transparent disabled:cursor-not-allowed',
  subtle:
    'rounded-full bg-[#f2f2f3] text-[#17191c] border border-transparent hover:bg-[#e7e7e9] disabled:text-[#a3a6af] disabled:cursor-not-allowed',
  link: 'rounded-none bg-transparent border-0 text-[#17191c] hover:underline underline-offset-4 px-0 h-auto disabled:text-[#a3a6af] disabled:no-underline',
  icon: 'rounded-full bg-transparent text-[#17191c] border border-transparent hover:bg-[#f2f2f3] p-0 w-10 h-10 disabled:text-[#a3a6af] disabled:hover:bg-transparent',
  danger:
    'rounded-full bg-[#fbe1d1] text-[#5d2a1a] border border-transparent hover:bg-[#f5d1bc] disabled:opacity-50 disabled:cursor-not-allowed',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-9 px-4 text-[14px]',
  md: 'h-11 px-5 text-[16px]',
  lg: 'h-12 px-6 text-[16px]',
};

export function buttonStyles({
  variant = 'primary',
  size = 'md',
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
} = {}) {
  return cn(
    'inline-flex items-center justify-center gap-2 font-normal leading-none whitespace-nowrap select-none transition-[color,background-color,border-color,transform,opacity] duration-150 cursor-pointer [&_svg]:shrink-0',
    variant !== 'link' &&
      'active:scale-[0.985] disabled:active:scale-100 motion-reduce:active:scale-100',
    variantClasses[variant],
    variant !== 'link' && variant !== 'icon' && sizeClasses[size],
    className
  );
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      loading = false,
      disabled,
      leftIcon,
      rightIcon,
      type = 'button',
      children,
      ...props
    },
    ref
  ) => {
    const isDisabled = disabled || loading;

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        className={buttonStyles({ variant, size, className })}
        {...props}
      >
        {loading ? (
          <span
            aria-hidden="true"
            className="inline-block h-4 w-4 shrink-0 animate-spin rounded-full border-[1.5px] border-current border-t-transparent"
          />
        ) : (
          leftIcon
        )}
        {children}
        {!loading && rightIcon}
      </button>
    );
  }
);

Button.displayName = 'Button';
