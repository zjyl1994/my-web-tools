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
  const resolved = preference === 'system' ? (prefersDark ? 'dark' : 'light') : preference;

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = resolved;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', resolved === 'dark' ? '#11161f' : '#f7f8fa');
    }
  }, [resolved]);

  return { preference, setPreference, resolved, isDark: resolved === 'dark' };
}
