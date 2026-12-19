import { useEffect, useLayoutEffect } from 'react';
import { useStoredState } from '@/hooks/use-stored-state';
import { usePrefersDark } from '@/hooks/use-prefers-dark';

type ThemePreference = 'system' | 'light' | 'dark';

const isThemePreference = (value: ThemePreference) => (
  value === 'system' || value === 'light' || value === 'dark'
);

export function useTheme() {
  const prefersDark = usePrefersDark();
  const [preference, setPreference] = useStoredState<ThemePreference>('layout.theme', 'system', isThemePreference);
  const systemTheme = prefersDark ? 'dark' : 'light';
  const resolved = preference === 'system' ? systemTheme : preference;

  useEffect(() => {
    if (preference === systemTheme) setPreference('system');
  }, [preference, systemTheme, setPreference]);

  function toggle() {
    const next = resolved === 'dark' ? 'light' : 'dark';
    setPreference(next === systemTheme ? 'system' : next);
  }

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = resolved;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', resolved === 'dark' ? '#18191b' : '#f6f7f9');
    }
  }, [resolved]);

  return { toggle, isDark: resolved === 'dark' };
}
