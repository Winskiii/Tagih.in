'use client';

import * as React from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

export type ToastVariant = 'default' | 'success' | 'error';

export interface ToastInput {
  title: string;
  description?: string;
  variant?: ToastVariant;
  actionLabel?: string;
  onAction?: () => void;
  duration?: number;
}

interface ToastItem extends ToastInput {
  id: string;
}

interface ToastContextValue {
  toast: (input: ToastInput) => string;
  dismiss: (id: string) => void;
}

const ToastContext = React.createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = React.useState<ToastItem[]>([]);
  const timersRef = React.useRef<Map<string, ReturnType<typeof setTimeout>>>(
    new Map()
  );

  const dismiss = React.useCallback((id: string) => {
    const existing = timersRef.current.get(id);
    if (existing) {
      clearTimeout(existing);
      timersRef.current.delete(id);
    }
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const toast = React.useCallback(
    (input: ToastInput) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const duration = input.duration ?? 4500;
      setItems((prev) => [...prev.slice(-3), { ...input, id }]);

      if (duration > 0) {
        const timer = setTimeout(() => {
          dismiss(id);
        }, duration);
        timersRef.current.set(id, timer);
      }
      return id;
    },
    [dismiss]
  );

  React.useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  return (
    <ToastContext.Provider value={{ toast, dismiss }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed bottom-6 left-1/2 z-[100] flex w-[calc(100%-32px)] max-w-[460px] -translate-x-1/2 flex-col items-center gap-2"
      >
        {items.map((item) => {
          const isError = item.variant === 'error';
          const isSuccess = item.variant === 'success';
          return (
            <div
              key={item.id}
              role={isError ? 'alert' : 'status'}
              className={cn(
                'steep-toast-in pointer-events-auto flex w-full items-center justify-between gap-3 rounded-[16px] px-4 py-3.5 text-[15px] leading-[1.4] shadow-[var(--shadow-subtle)] transition-all duration-200',
                isError
                  ? 'steep-toast-error border-l-2 border-[#5d2a1a] bg-[#fbe1d1] text-[#5d2a1a]'
                  : 'steep-toast-default bg-white text-[#17191c]'
              )}
            >
              <div className="flex min-w-0 items-start gap-2.5">
                {isSuccess && (
                  <span
                    aria-hidden="true"
                    className="steep-check-pop mt-[3px] inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#17191c] text-[10px] leading-none text-white"
                  >
                    ✓
                  </span>
                )}
                <div className="min-w-0">
                  <p className="font-[450]">{item.title}</p>
                  {item.description && (
                    <p
                      className={cn(
                        'mt-0.5 text-[13px]',
                        isError ? 'text-[#5d2a1a]/80' : 'text-[#6b6f7a]'
                      )}
                    >
                      {item.description}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {item.actionLabel && item.onAction && (
                  <button
                    type="button"
                    onClick={() => {
                      item.onAction?.();
                      dismiss(item.id);
                    }}
                    className={cn(
                      'text-[14px] font-[450] underline-offset-4 hover:underline cursor-pointer whitespace-nowrap',
                      isError ? 'text-[#5d2a1a]' : 'text-[#17191c]'
                    )}
                  >
                    {item.actionLabel}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => dismiss(item.id)}
                  aria-label="Dismiss notification"
                  className={cn(
                    'inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors cursor-pointer',
                    isError
                      ? 'text-[#5d2a1a]/70 hover:bg-[#5d2a1a]/10'
                      : 'text-[#777b86] hover:bg-[#f2f2f3]'
                  )}
                >
                  <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = React.useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return ctx;
}
