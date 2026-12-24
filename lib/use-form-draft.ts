'use client';

import * as React from 'react';

const DRAFT_PREFIX = 'tagihin:draft:';

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

/**
 * SSR-safe hook that persists unsaved form state in `sessionStorage`
 * so switching EN/ID locale or theme never loses in-progress inputs.
 */
export function useFormDraft<T>(
  storageKey: string,
  initialValue: T
): [T, React.Dispatch<React.SetStateAction<T>>, () => void] {
  const fullKey = `${DRAFT_PREFIX}${storageKey}`;
  const [value, setRawValue] = React.useState<T>(initialValue);
  const initialRef = React.useRef<T>(initialValue);
  const hydratedRef = React.useRef(false);
  const dirtyRef = React.useRef(false);

  // Hydrate from sessionStorage on mount (post-SSR) to prevent hydration mismatch
  React.useEffect(() => {
    hydratedRef.current = false;
    dirtyRef.current = false;
    try {
      const raw = window.sessionStorage.getItem(fullKey);
      if (raw !== null) {
        const parsed = JSON.parse(raw) as T;
        if (isPlainObject(initialRef.current) && isPlainObject(parsed)) {
          setRawValue({ ...initialRef.current, ...parsed });
        } else {
          setRawValue(parsed);
        }
      }
    } catch {
      // Ignore malformed JSON or restricted storage environments
    }
    hydratedRef.current = true;
  }, [fullKey]);

  // Persist updates to sessionStorage only after hydration and user mutation
  React.useEffect(() => {
    if (!hydratedRef.current || !dirtyRef.current) return;
    try {
      window.sessionStorage.setItem(fullKey, JSON.stringify(value));
    } catch {
      // Ignore quota exceeded or private browsing restrictions
    }
  }, [fullKey, value]);

  const setValue = React.useCallback<React.Dispatch<React.SetStateAction<T>>>(
    (updater) => {
      dirtyRef.current = true;
      setRawValue(updater);
    },
    []
  );

  const clearDraft = React.useCallback(() => {
    dirtyRef.current = false;
    try {
      window.sessionStorage.removeItem(fullKey);
    } catch {
      // Ignore storage errors
    }
  }, [fullKey]);

  return [value, setValue, clearDraft];
}
