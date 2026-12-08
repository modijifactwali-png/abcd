import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../lib/theme';

export function ThemeSwitcher() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  const handleToggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    toggleTheme({
      x: Math.round(rect.left + rect.width / 2),
      y: Math.round(rect.top + rect.height / 2),
    });
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      title={isDark ? 'Dark Mode (click for Light Mode)' : 'Light Mode (click for Dark Mode)'}
      onClick={handleToggle}
      data-dark={isDark ? 'true' : 'false'}
      className="theme-capsule relative inline-flex h-9 w-[4.25rem] shrink-0 items-center rounded-full border p-1 cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/50"
    >
      {/* Subtle twinkling stars visible on the left side when Dark Mode is active */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute left-2.5 flex items-center gap-0.5 transition-all duration-300 ${
          isDark ? 'opacity-100 scale-100' : 'opacity-0 scale-50'
        }`}
      >
        <span className="h-1 w-1 rounded-full bg-white/80" />
        <span className="h-0.5 w-0.5 -mt-2 rounded-full bg-blue-300/90" />
      </span>

      {/* Left (Sun) & Right (Moon) ambient track icons */}
      <span
        aria-hidden="true"
        className="pointer-events-none flex w-full items-center justify-between px-1.5"
      >
        <Sun
          className={`h-3.5 w-3.5 transition-all duration-300 ${
            isDark ? 'opacity-45 text-zinc-400 scale-90' : 'opacity-0 scale-75'
          }`}
        />
        <Moon
          className={`h-3.5 w-3.5 transition-all duration-300 ${
            isDark ? 'opacity-0 scale-75' : 'opacity-55 text-slate-500 scale-90'
          }`}
        />
      </span>

      {/* Spring-sliding circular capsule thumb */}
      <span
        aria-hidden="true"
        className="theme-capsule-thumb absolute left-1 top-1 flex h-7 w-7 items-center justify-center rounded-full"
        style={{
          transform: isDark ? 'translateX(2rem)' : 'translateX(0)',
        }}
      >
        {isDark ? (
          <Moon className="h-3.5 w-3.5 text-white theme-icon-dark theme-icon-active" />
        ) : (
          <Sun className="h-3.5 w-3.5 text-[#D97706] theme-icon-light theme-icon-active" />
        )}
      </span>
    </button>
  );
}
