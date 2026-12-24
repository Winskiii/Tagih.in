'use client';

import * as React from 'react';
import * as SelectPrimitive from '@radix-ui/react-select';
import { Check, ChevronDown } from 'lucide-react';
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

const EMPTY_SENTINEL = '__EMPTY__';

interface ParsedSelectOption {
  type: 'option';
  value: string;
  label: React.ReactNode;
  textLabel: string;
  disabled?: boolean;
}

interface ParsedSelectGroup {
  type: 'group';
  label: string;
  options: ParsedSelectOption[];
}

type ParsedSelectNode = ParsedSelectOption | ParsedSelectGroup;

function extractTextContent(node: React.ReactNode): string {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractTextContent).join('');
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return extractTextContent(node.props.children);
  }
  return '';
}

function parseSelectChildren(children: React.ReactNode): ParsedSelectNode[] {
  const result: ParsedSelectNode[] = [];

  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) return;

    if (child.type === React.Fragment) {
      const fragProps = child.props as { children?: React.ReactNode };
      result.push(...parseSelectChildren(fragProps.children));
      return;
    }

    if (child.type === 'option') {
      const optProps = child.props as React.OptionHTMLAttributes<HTMLOptionElement>;
      const textLabel = extractTextContent(optProps.children);
      const rawValue =
        optProps.value !== undefined ? String(optProps.value) : textLabel;
      result.push({
        type: 'option',
        value: rawValue,
        label: optProps.children,
        textLabel,
        disabled: optProps.disabled,
      });
      return;
    }

    if (child.type === 'optgroup') {
      const groupProps =
        child.props as React.OptgroupHTMLAttributes<HTMLOptGroupElement>;
      const nested = parseSelectChildren(groupProps.children).filter(
        (n): n is ParsedSelectOption => n.type === 'option'
      );
      if (nested.length > 0) {
        result.push({
          type: 'group',
          label: groupProps.label ?? '',
          options: nested,
        });
      }
    }
  });

  return result;
}

export interface SelectProps
  extends Omit<
    React.SelectHTMLAttributes<HTMLSelectElement>,
    'onChange' | 'value' | 'defaultValue'
  > {
  label?: string;
  hint?: string;
  error?: string;
  containerClassName?: string;
  placeholder?: string;
  value?: string | number | readonly string[];
  defaultValue?: string | number | readonly string[];
  onChange?: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  onValueChange?: (value: string) => void;
}

export const Select = React.forwardRef<HTMLButtonElement, SelectProps>(
  (
    {
      className,
      containerClassName,
      label,
      hint,
      error,
      id,
      name,
      disabled,
      required,
      value,
      defaultValue,
      onChange,
      onValueChange,
      placeholder,
      children,
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledBy,
      'aria-describedby': ariaDescribedBy,
    },
    ref
  ) => {
    const generatedId = React.useId();
    const selectId = id ?? generatedId;

    const parsedNodes = React.useMemo(
      () => parseSelectChildren(children),
      [children]
    );

    const hasEmptyOption = React.useMemo(
      () =>
        parsedNodes.some((node) =>
          node.type === 'option'
            ? node.value === ''
            : node.options.some((opt) => opt.value === '')
        ),
      [parsedNodes]
    );

    const toRadixValue = React.useCallback(
      (raw: string | number | readonly string[] | undefined): string | undefined => {
        if (raw === undefined) return undefined;
        const str = String(raw);
        if (str === '') return hasEmptyOption ? EMPTY_SENTINEL : '';
        return str;
      },
      [hasEmptyOption]
    );

    const handleValueChange = React.useCallback(
      (radixVal: string) => {
        const nextVal = radixVal === EMPTY_SENTINEL ? '' : radixVal;
        onValueChange?.(nextVal);
        if (onChange) {
          const syntheticEvent = {
            target: { value: nextVal, name: name ?? '' },
            currentTarget: { value: nextVal, name: name ?? '' },
          } as React.ChangeEvent<HTMLSelectElement>;
          onChange(syntheticEvent);
        }
      },
      [name, onChange, onValueChange]
    );

    const renderOption = (opt: ParsedSelectOption, keyPrefix: string) => {
      const itemValue = opt.value === '' ? EMPTY_SENTINEL : opt.value;
      return (
        <SelectPrimitive.Item
          key={`${keyPrefix}-${itemValue}`}
          value={itemValue}
          disabled={opt.disabled}
          textValue={opt.textLabel || undefined}
          className="steep-select-item relative flex w-full cursor-pointer select-none items-center justify-between gap-2 rounded-[12px] px-3.5 py-2.5 text-[14.5px] leading-[1.35] text-[#17191c] outline-none transition-colors data-[highlighted]:bg-[#f2f2f3] data-[state=checked]:font-[500] data-[disabled]:pointer-events-none data-[disabled]:opacity-45"
        >
          <SelectPrimitive.ItemText>{opt.label}</SelectPrimitive.ItemText>
          <SelectPrimitive.ItemIndicator className="ml-2 inline-flex shrink-0 items-center text-[#17191c]">
            <Check className="h-4 w-4" strokeWidth={1.75} />
          </SelectPrimitive.ItemIndicator>
        </SelectPrimitive.Item>
      );
    };

    const describedBy = error
      ? `${selectId}-error`
      : hint
        ? `${selectId}-hint`
        : ariaDescribedBy;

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
        <SelectPrimitive.Root
          value={value !== undefined ? toRadixValue(value) : undefined}
          defaultValue={
            defaultValue !== undefined ? toRadixValue(defaultValue) : undefined
          }
          onValueChange={handleValueChange}
          disabled={disabled}
          name={name}
          required={required}
        >
          <SelectPrimitive.Trigger
            ref={ref}
            id={selectId}
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledBy}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            className={cn(
              'steep-select-trigger group flex w-full items-center justify-between gap-2 rounded-[16px] border border-[#ececec] bg-white px-4 h-[48px] text-[15px] leading-[1.35] text-[#17191c] transition-all duration-150 cursor-pointer focus:outline-none focus:border-[#17191c] focus:ring-[3px] focus:ring-[#17191c]/[0.08] data-[state=open]:border-[#17191c] data-[state=open]:ring-[3px] data-[state=open]:ring-[#17191c]/[0.08] disabled:bg-[#f2f2f3] disabled:text-[#a3a6af] disabled:cursor-not-allowed',
              error && errorFieldClass,
              className
            )}
          >
            <span className="truncate text-left">
              <SelectPrimitive.Value placeholder={placeholder} />
            </span>
            <SelectPrimitive.Icon asChild>
              <ChevronDown
                aria-hidden="true"
                className="h-4 w-4 shrink-0 text-[#777b86] transition-transform duration-200 group-data-[state=open]:rotate-180"
                strokeWidth={1.5}
              />
            </SelectPrimitive.Icon>
          </SelectPrimitive.Trigger>

          <SelectPrimitive.Portal>
            <SelectPrimitive.Content
              position="popper"
              sideOffset={6}
              align="start"
              className="steep-select-content z-[70] min-w-[var(--radix-select-trigger-width)] max-h-[280px] overflow-hidden rounded-[20px] border border-[#ececec] bg-white p-1.5 shadow-[var(--shadow-subtle-2)]"
            >
              <SelectPrimitive.Viewport className="max-h-[266px] overflow-y-auto">
                {parsedNodes.map((node, idx) =>
                  node.type === 'group' ? (
                    <SelectPrimitive.Group key={`group-${idx}-${node.label}`}>
                      {node.label && (
                        <SelectPrimitive.Label className="px-3.5 py-1.5 text-[12px] font-[500] text-[#777b86]">
                          {node.label}
                        </SelectPrimitive.Label>
                      )}
                      {node.options.map((opt, optIdx) =>
                        renderOption(opt, `g${idx}-o${optIdx}`)
                      )}
                    </SelectPrimitive.Group>
                  ) : (
                    renderOption(node, `o${idx}`)
                  )
                )}
              </SelectPrimitive.Viewport>
            </SelectPrimitive.Content>
          </SelectPrimitive.Portal>
        </SelectPrimitive.Root>
        {error ? (
          <p
            id={`${selectId}-error`}
            role="alert"
            className="mt-1.5 rounded-[12px] border-l-2 border-[#5d2a1a] bg-[#fbe1d1] px-3 py-1.5 text-[13px] leading-[1.4] text-[#5d2a1a]"
          >
            {error}
          </p>
        ) : hint ? (
          <p
            id={`${selectId}-hint`}
            className="mt-1.5 text-[13px] leading-[1.4] text-[#6b6f7a]"
          >
            {hint}
          </p>
        ) : null}
      </div>
    );
  }
);

Select.displayName = 'Select';
