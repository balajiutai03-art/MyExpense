import { useEffect } from 'react';
import { ACCENT_THEME_MAP } from '../constants/categories';
import type { AccentTheme, ThemeMode } from '../types/expense';

export function useTheme(theme: ThemeMode, accentTheme: AccentTheme = 'emerald'): void {
  useEffect(() => {
    const root = document.documentElement;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const accentMeta = ACCENT_THEME_MAP[accentTheme] ?? ACCENT_THEME_MAP.emerald;

    const applyTheme = () => {
      const shouldBeDark = theme === 'dark' || (theme === 'system' && mediaQuery.matches);
      root.classList.toggle('dark', shouldBeDark);
      root.setAttribute('data-accent', accentMeta.id);
      const themeMeta = document.querySelector('meta[name="theme-color"]');
      if (themeMeta) {
        themeMeta.setAttribute('content', shouldBeDark ? '#0B0E12' : accentMeta.themeColor);
      }
    };

    applyTheme();

    if (theme === 'system') {
      mediaQuery.addEventListener('change', applyTheme);
      return () => mediaQuery.removeEventListener('change', applyTheme);
    }
  }, [theme, accentTheme]);
}
