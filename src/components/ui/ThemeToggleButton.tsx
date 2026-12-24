import React, { useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

interface ThemeToggleButtonProps {
  className?: string;
}

export function ThemeToggleButton({ className = '' }: ThemeToggleButtonProps) {
  const { isDark, toggleTheme } = useTheme();
  const [squashing, setSquashing] = useState(false);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX > 0 ? e.clientX : rect.left + rect.width / 2;
    const y = e.clientY > 0 ? e.clientY : rect.top + rect.height / 2;

    setSquashing(true);
    window.setTimeout(() => setSquashing(false), 260);

    toggleTheme({ x, y });
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label="Dark/Light mode"
      aria-pressed={isDark}
      title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      data-testid="theme-toggle"
      className={`group cq-btn-squash min-h-[44px] inline-flex items-center p-0.5 sm:p-1 rounded-full bg-[var(--surface-2)] border-2 border-[var(--accent)]/45 hover:border-[var(--accent-strong)] shadow-sm transition-all duration-300 cursor-pointer shrink-0 select-none ${className}`}
    >
      <span className="relative grid grid-cols-2 items-center">
        <span
          aria-hidden="true"
          className={`absolute inset-y-0 left-0 w-1/2 rounded-full bg-[var(--accent-strong)] shadow-sm transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isDark ? 'translate-x-full' : 'translate-x-0'
          } ${squashing ? 'scale-x-110 scale-y-90' : 'scale-100'}`}
        />
        <span
          className={`relative z-10 inline-flex items-center justify-center gap-0.5 sm:gap-1 px-1.5 py-1 sm:px-2.5 sm:py-1 rounded-full text-[10.5px] sm:text-[12px] font-black transition-colors duration-300 ${
            !isDark ? 'text-white' : 'text-[var(--nav-text)] opacity-75 group-hover:opacity-100'
          }`}
        >
          <Sun className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
          <span>Light</span>
        </span>
        <span
          className={`relative z-10 inline-flex items-center justify-center gap-0.5 sm:gap-1 px-1.5 py-1 sm:px-2.5 sm:py-1 rounded-full text-[10.5px] sm:text-[12px] font-black transition-colors duration-300 ${
            isDark ? 'text-white' : 'text-[var(--nav-text)] opacity-75 group-hover:opacity-100'
          }`}
        >
          <Moon className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
          <span>Dark</span>
        </span>
      </span>
    </button>
  );
}
