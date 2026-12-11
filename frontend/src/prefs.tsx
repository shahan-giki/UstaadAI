import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { createContext, useContext } from 'react';
import { t, type StringKey } from './i18n/strings';

/** The shop UI is Roman Urdu only. Urdu script is not a screen language. */
export const UI_LANG = 'roman_ur' as const;

type Prefs = {
  night: boolean;
  toggleNight: () => void;
};

const Ctx = createContext<Prefs | null>(null);

function readNight() {
  try {
    return localStorage.getItem('sp-night') === '1';
  } catch {
    return false;
  }
}

function apply(night: boolean) {
  const root = document.documentElement;
  root.classList.toggle('night', night);
  root.lang = 'en';
  root.dir = 'ltr';
}

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [night, setNight] = useState(readNight);

  useEffect(() => {
    apply(night);
  }, [night]);

  const toggleNight = useCallback(() => {
    setNight((on) => {
      const next = !on;
      try {
        localStorage.setItem('sp-night', next ? '1' : '0');
      } catch {
        /* private mode */
      }
      return next;
    });
  }, []);

  return <Ctx.Provider value={{ night, toggleNight }}>{children}</Ctx.Provider>;
}

export function usePrefs() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('usePrefs outside PrefsProvider');
  return ctx;
}

export function useT() {
  return useCallback((key: StringKey, vars?: Record<string, string | number>) => {
    const raw = t(key, UI_LANG);
    if (!vars) return raw;
    return raw.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
  }, []);
}
