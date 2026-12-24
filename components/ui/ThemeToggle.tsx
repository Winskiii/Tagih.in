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

  const isDark = mounted && theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Dark mode (click for Light)' : 'Light mode (click for Dark)'}
      className="steep-theme-toggle fixed bottom-20 right-4 z-50 inline-flex h-12 w-12 items-center justify-center overflow-hidden rounded-full border transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer sm:bottom-6 sm:right-6"
    >
      {/* Sun icon: centered in Light mode, flies UP and out in Dark mode */}
      <span
        aria-hidden="true"
        className={`absolute inset-0 flex items-center justify-center transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
          isDark
            ? '-translate-y-11 scale-75 rotate-45 opacity-0'
            : 'translate-y-0 scale-100 rotate-0 opacity-100'
        }`}
      >
        <Sun className="h-5 w-5" strokeWidth={1.75} />
      </span>

      {/* Moon icon: parked BELOW in Light mode, flies UP into center in Dark mode */}
      <span
        aria-hidden="true"
        className={`absolute inset-0 flex items-center justify-center transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
          isDark
            ? 'translate-y-0 scale-100 rotate-0 opacity-100'
            : 'translate-y-11 scale-75 -rotate-45 opacity-0'
        }`}
      >
        <Moon className="h-5 w-5" strokeWidth={1.75} />
      </span>
    </button>
  );
}
