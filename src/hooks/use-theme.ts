import { useLayoutEffect } from 'react';
import { useStoredState } from '@/hooks/use-stored-state';
import { usePrefersDark } from '@/hooks/use-prefers-dark';

export type ThemePreference = 'system' | 'light' | 'dark';

const isThemePreference = (value: ThemePreference) => (
  value === 'system' || value === 'light' || value === 'dark'
);

export function useTheme() {
  const prefersDark = usePrefersDark();
  const [preference, setPreference] = useStoredState<ThemePreference>('layout.theme', 'system', isThemePreference);

  useLayoutEffect(() => {
    const root = document.documentElement;
    if (preference === 'system') {
      root.removeAttribute('data-theme');
    } else {
      root.dataset.theme = preference;
    }
  }, [preference]);

  const resolved = preference === 'system' ? (prefersDark ? 'dark' : 'light') : preference;
  return { preference, setPreference, resolved, isDark: resolved === 'dark' };
}
