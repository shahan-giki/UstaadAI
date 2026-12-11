import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { createContext, useContext } from 'react';
import { api } from './api/endpoints';
import { useMe } from './auth';
import { t, type StringKey } from './i18n/strings';

export type UiLang = 'ur' | 'roman_ur';

const DIGITS = '۰۱۲۳۴۵۶۷۸۹';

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
    return localStorage.getItem('sp-ui-lang') === 'roman_ur' ? 'roman_ur' : 'ur';
  } catch {
    return 'ur';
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

export function useT() {
  const { lang } = usePrefs();
  return useCallback(
    (key: StringKey, vars?: Record<string, string | number>) => {
      const raw = t(key, lang);
      if (!vars) return raw;
      return raw.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
    },
    [lang],
  );
}

/** Switch the whole website, and the signed-in account, between Urdu and Roman Urdu. */
export function useSetUiLang() {
  const { setLang } = usePrefs();
  const me = useMe();
  const qc = useQueryClient();
  return (next: UiLang) => {
    setLang(next);
    if (!me.data || me.data.preferred_language === next) return;
    api.setLanguage(next).then((r) => qc.setQueryData(['me'], r.user)).catch(() => {});
  };
}

export function localNum(n: number, lang: UiLang) {
  const s = String(n);
  return lang === 'ur' ? s.replace(/\d/g, (d) => DIGITS[Number(d)] ?? d) : s;
}
