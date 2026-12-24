import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { prefersReducedMotion } from '../lib/motion';
import {
  DEFAULT_THEME,
  THEME_STORAGE_KEY,
  resolveStoredTheme,
  toggleThemeMode,
  type ThemeMode,
} from '../lib/theme';

export interface ThemeWipeOrigin {
  x: number;
  y: number;
}

interface ThemeContextValue {
  theme: ThemeMode;
  isDark: boolean;
  setTheme: (next: ThemeMode, origin?: ThemeWipeOrigin) => void;
  toggleTheme: (origin?: ThemeWipeOrigin) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function readInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return DEFAULT_THEME;
  try {
    const attr = document.documentElement.getAttribute('data-theme');
    if (attr === 'dark' || attr === 'light') return attr;
    return resolveStoredTheme(window.localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return DEFAULT_THEME;
  }
}

function applyThemeToDocument(next: ThemeMode) {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-theme', next);
  document.documentElement.style.colorScheme = next;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch {
    // Ignore storage quota / private mode failures
  }
}

type DocumentWithViewTransition = Document & {
  startViewTransition?: (callback: () => void) => {
    ready: Promise<void>;
    finished: Promise<void>;
  };
};

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(readInitialTheme);
  const transitionTimerRef = useRef<number | null>(null);

  const triggerSmoothTransition = useCallback(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    root.classList.add('theme-switching');
    if (transitionTimerRef.current !== null) {
      window.clearTimeout(transitionTimerRef.current);
    }
    transitionTimerRef.current = window.setTimeout(() => {
      root.classList.remove('theme-switching');
      transitionTimerRef.current = null;
    }, 320);
  }, []);

  useEffect(() => {
    return () => {
      if (transitionTimerRef.current !== null) {
        window.clearTimeout(transitionTimerRef.current);
      }
      if (typeof document !== 'undefined') {
        document.documentElement.classList.remove('theme-switching');
        document.documentElement.classList.remove('theme-wiping');
      }
    };
  }, []);

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  const applyWithWipe = useCallback(
    (resolveNext: (prev: ThemeMode) => ThemeMode, origin?: ThemeWipeOrigin) => {
      const nextTheme = resolveNext(theme);
      if (nextTheme === theme) return;

      const doc = typeof document !== 'undefined' ? (document as DocumentWithViewTransition) : null;
      if (!doc || typeof doc.startViewTransition !== 'function' || prefersReducedMotion()) {
        triggerSmoothTransition();
        setThemeState(nextTheme);
        return;
      }

      const x = origin?.x ?? window.innerWidth - 72;
      const y = origin?.y ?? 28;
      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      const root = doc.documentElement;
      root.classList.remove('theme-switching');
      root.classList.add('theme-wiping');

      try {
        const vt = doc.startViewTransition(() => {
          applyThemeToDocument(nextTheme);
          flushSync(() => {
            setThemeState(nextTheme);
          });
        });

        void vt.ready
          .then(() => {
            root.animate(
              {
                clipPath: [
                  `circle(0px at ${x}px ${y}px)`,
                  `circle(${Math.ceil(endRadius)}px at ${x}px ${y}px)`,
                ],
              },
              {
                duration: 460,
                easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
                pseudoElement: '::view-transition-new(root)',
              }
            );
          })
          .catch(() => {
            // Fallback already updated theme state
          });

        void vt.finished.finally(() => {
          root.classList.remove('theme-wiping');
        });
      } catch {
        root.classList.remove('theme-wiping');
        triggerSmoothTransition();
        setThemeState(nextTheme);
      }
    },
    [theme, triggerSmoothTransition]
  );

  const setTheme = useCallback(
    (next: ThemeMode, origin?: ThemeWipeOrigin) => {
      applyWithWipe(() => next, origin);
    },
    [applyWithWipe]
  );

  const toggleTheme = useCallback(
    (origin?: ThemeWipeOrigin) => {
      applyWithWipe((prev) => toggleThemeMode(prev), origin);
    },
    [applyWithWipe]
  );

  return (
    <ThemeContext.Provider
      value={{
        theme,
        isDark: theme === 'dark',
        setTheme,
        toggleTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
