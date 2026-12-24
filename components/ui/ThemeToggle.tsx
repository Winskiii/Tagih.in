'use client';

import * as React from 'react';
import { Moon, Sun } from 'lucide-react';

const STORAGE_KEY = 'tagihin-theme';

export function ThemeToggle() {
  const [theme, setTheme] = React.useState<'light' | 'dark'>('light');
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    const isDark = document.documentElement.classList.contains('dark');
    setTheme(isDark ? 'dark' : 'light');
    setMounted(true);
  }, []);

  const toggleTheme = () => {
    const next: 'light' | 'dark' = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    document.documentElement.classList.toggle('dark', next === 'dark');
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage errors in restricted environments
    }
  };

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={
        theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
      }
      title={theme === 'dark' ? 'Dark mode (click for Light)' : 'Light mode (click for Dark)'}
      className="steep-theme-toggle fixed bottom-20 right-4 z-50 inline-flex h-12 w-12 items-center justify-center rounded-full border transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer sm:bottom-6 sm:right-6"
    >
      {mounted && theme === 'dark' ? (
        <Moon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
      ) : (
        <Sun className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
      )}
    </button>
  );
}
