'use client';

import * as React from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

const baseFieldClass =
  'w-full bg-white border border-[#ececec] rounded-[16px] px-4 py-3.5 text-[16px] leading-[1.35] text-[#17191c] placeholder:text-[#a3a6af] transition-colors duration-150 focus:outline-none focus:border-[#17191c] focus:ring-[3px] focus:ring-[#17191c]/[0.08] disabled:bg-[#f2f2f3] disabled:text-[#a3a6af] disabled:cursor-not-allowed';

const errorFieldClass = 'border-[#5d2a1a] focus:border-[#5d2a1a]';

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  leftAddon?: React.ReactNode;
  rightAddon?: React.ReactNode;
  containerClassName?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      containerClassName,
      label,
      hint,
      error,
      leftAddon,
      rightAddon,
      id,
      ...props
    },
    ref
  ) => {
    const generatedId = React.useId();
    const inputId = id ?? generatedId;

    return (
      <div className={cn('w-full', containerClassName)}>
        {label && (
          <label
            htmlFor={inputId}
            className="mb-1.5 block text-[14px] font-[450] leading-[1.4] text-[#17191c]"
          >
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {leftAddon && (
            <span className="pointer-events-none absolute left-4 text-[#777b86]">
              {leftAddon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            aria-invalid={error ? true : undefined}
            aria-describedby={
              error
                ? `${inputId}-error`
                : hint
                  ? `${inputId}-hint`
                  : undefined
            }
            className={cn(
              baseFieldClass,
              leftAddon && 'pl-11',
              rightAddon && 'pr-11',
              error && errorFieldClass,
              className
            )}
            {...props}
          />
          {rightAddon && (
            <span className="absolute right-4 text-[#777b86]">
              {rightAddon}
            </span>
          )}
        </div>
        {error ? (
          <p
            id={`${inputId}-error`}
            role="alert"
            className="mt-1.5 rounded-[12px] border-l-2 border-[#5d2a1a] bg-[#fbe1d1] px-3 py-1.5 text-[13px] leading-[1.4] text-[#5d2a1a]"
          >
            {error}
          </p>
        ) : hint ? (
          <p
            id={`${inputId}-hint`}
            className="mt-1.5 text-[13px] leading-[1.4] text-[#6b6f7a]"
          >
            {hint}
          </p>
        ) : null}
      </div>
    );
  }
);

Input.displayName = 'Input';

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
  containerClassName?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    { className, containerClassName, label, hint, error, id, rows = 3, ...props },
    ref
  ) => {
    const generatedId = React.useId();
    const inputId = id ?? generatedId;

    return (
      <div className={cn('w-full', containerClassName)}>
        {label && (
          <label
            htmlFor={inputId}
            className="mb-1.5 block text-[14px] font-[450] leading-[1.4] text-[#17191c]"
          >
            {label}
          </label>
        )}
        <textarea
          ref={ref}
          id={inputId}
          rows={rows}
          aria-invalid={error ? true : undefined}
          className={cn(
            baseFieldClass,
            'resize-y min-h-[96px]',
            error && errorFieldClass,
            className
          )}
          {...props}
        />
        {error ? (
          <p
            role="alert"
            className="mt-1.5 rounded-[12px] border-l-2 border-[#5d2a1a] bg-[#fbe1d1] px-3 py-1.5 text-[13px] leading-[1.4] text-[#5d2a1a]"
          >
            {error}
          </p>
        ) : hint ? (
          <p className="mt-1.5 text-[13px] leading-[1.4] text-[#6b6f7a]">
            {hint}
          </p>
        ) : null}
      </div>
    );
  }
);

Textarea.displayName = 'Textarea';

export interface SelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  hint?: string;
  error?: string;
  containerClassName?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, containerClassName, label, hint, error, id, children, ...props }, ref) => {
    const generatedId = React.useId();
    const selectId = id ?? generatedId;

    return (
      <div className={cn('w-full', containerClassName)}>
        {label && (
          <label
            htmlFor={selectId}
            className="mb-1.5 block text-[14px] font-[450] leading-[1.4] text-[#17191c]"
          >
            {label}
          </label>
        )}
        <div className="relative">
          <select
            ref={ref}
            id={selectId}
            aria-invalid={error ? true : undefined}
            className={cn(
              baseFieldClass,
              'appearance-none pr-10 cursor-pointer',
              error && errorFieldClass,
              className
            )}
            {...props}
          >
            {children}
          </select>
          <ChevronDown
            aria-hidden="true"
            className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#777b86]"
            strokeWidth={1.5}
          />
        </div>
        {error ? (
          <p
            role="alert"
            className="mt-1.5 rounded-[12px] border-l-2 border-[#5d2a1a] bg-[#fbe1d1] px-3 py-1.5 text-[13px] leading-[1.4] text-[#5d2a1a]"
          >
            {error}
          </p>
        ) : hint ? (
          <p className="mt-1.5 text-[13px] leading-[1.4] text-[#6b6f7a]">
            {hint}
          </p>
        ) : null}
      </div>
    );
  }
);

Select.displayName = 'Select';
