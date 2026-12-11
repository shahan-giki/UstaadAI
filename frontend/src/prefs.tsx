import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { createContext, useContext } from 'react';
import { t, type StringKey } from './i18n/strings';

/** Screen language. English is the default. Urdu is the Nastaliq script, not Roman Urdu. */
export type UiLang = 'en' | 'ur';

type Prefs = {
  night: boolean;
  toggleNight: () => void;
  lang: UiLang;
  setLang: (lang: UiLang) => void;
};

const Ctx = createContext<Prefs | null>(null);

function readNight() {
  try {
    return localStorage.getItem('sp-night') === '1';
  } catch {
    return false;
  }
}

function readLang(): UiLang {
  try {
    return localStorage.getItem('sp-ui-lang') === 'ur' ? 'ur' : 'en';
  } catch {
    return 'en';
  }
}

function apply(night: boolean, lang: UiLang) {
  const root = document.documentElement;
  root.classList.toggle('night', night);
  root.lang = lang === 'ur' ? 'ur' : 'en';
  root.dir = lang === 'ur' ? 'rtl' : 'ltr';
}

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [night, setNight] = useState(readNight);
  const [lang, setLangState] = useState<UiLang>(readLang);

  useEffect(() => {
    apply(night, lang);
  }, [night, lang]);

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

  const setLang = useCallback((next: UiLang) => {
    setLangState(next);
    try {
      localStorage.setItem('sp-ui-lang', next);
    } catch {
      /* private mode */
    }
  }, []);

  return <Ctx.Provider value={{ night, toggleNight, lang, setLang }}>{children}</Ctx.Provider>;
}

export function usePrefs() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('usePrefs outside PrefsProvider');
  return ctx;
}

export function useUiLang(): UiLang {
  return usePrefs().lang;
}

export function useT() {
  const lang = useUiLang();
  return useCallback((key: StringKey, vars?: Record<string, string | number>) => {
    const raw = t(key, lang);
    if (!vars) return raw;
    return raw.replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? ''));
  }, [lang]);
}
