import { useCallback, useEffect, useRef, useState } from 'react';
import { encodeStoredList, readLocalStorage, readStoredList, repairLocalStorage, writeLocalStorage } from '@/utils/local-storage';

const STORAGE_WRITE_DELAY = 300;

export function useStorageRepair(repair: Parameters<typeof repairLocalStorage>[0]) {
  useEffect(() => repairLocalStorage(repair), [repair]);
}

export function useSaveStoredValue<T>(
  key: string | null,
  value: T,
  encode: (value: T) => string | null = JSON.stringify,
  onError?: () => void,
) {
  const previous = useRef({ key, value });
  const pending = useRef<{ key: string; value: T; encode: (value: T) => string | null; onError?: () => void } | null>(null);
  const timer = useRef<number | null>(null);

  const flush = useCallback(() => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
    const item = pending.current;
    pending.current = null;
    if (item && !writeLocalStorage(item.key, item.encode(item.value))) {
      item.onError?.();
    }
  }, []);

  useEffect(() => {
    const previousState = previous.current;
    const changed = previousState.key === key && !Object.is(previousState.value, value);
    previous.current = { key, value };

    if (previousState.key !== key) {
      flush();
    }
    if (key === null || !changed) {
      return;
    }

    pending.current = { key, value, encode, onError };
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
    }
    timer.current = window.setTimeout(flush, STORAGE_WRITE_DELAY);
  }, [encode, flush, key, onError, value]);

  useEffect(() => {
    const flushWhenHidden = () => {
      if (document.visibilityState === 'hidden') {
        flush();
      }
    };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', flushWhenHidden);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', flushWhenHidden);
      flush();
    };
  }, [flush]);
}

export function useStoredState<T>(key: string, defaultValue: T, validate?: (value: T) => boolean) {
  const [stored] = useState(() => readLocalStorage(key, (raw) => {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== typeof defaultValue || parsed === null || Array.isArray(parsed) !== Array.isArray(defaultValue)) return;
    const value = parsed as T;
    if (!validate || validate(value)) return { value };
  }));
  const [value, setValue] = useState(() => stored.value ?? defaultValue);
  useStorageRepair(stored.repair);
  useSaveStoredValue(key, value);
  return [value, setValue] as const;
}

export function useStoredList<T>(key: string, decodeItem: (item: unknown) => T | undefined, unique = false) {
  const [stored] = useState(() => readStoredList(key, decodeItem, unique));
  const [items, setItems] = useState(stored.value ?? []);
  useStorageRepair(stored.repair);
  useSaveStoredValue(key, items, encodeStoredList);
  return [items, setItems] as const;
}
