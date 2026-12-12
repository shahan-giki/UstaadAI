import { usePrefs, useT, type UiLang } from '../prefs';

function Moon() {
  return (
    <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 14.5A8.5 8.5 0 1 1 9.5 3 7 7 0 0 0 21 14.5z" />
    </svg>
  );
}

function Sun() {
  return (
    <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  );
}

/** English is the default. اردو switches every menu into Urdu script. */
export function LangToggle({ light = false }: { light?: boolean }) {
  const { lang, setLang } = usePrefs();
  const face = (id: UiLang) => {
    const on = lang === id;
    if (light) return on ? 'bg-white text-indigo' : 'text-white/85';
    return on ? 'bg-indigo text-white shadow-sm' : 'text-muted hover:text-ink';
  };
  return (
    <div role="group" aria-label="Language" className={`flex h-11 shrink-0 items-center rounded-full p-0.5 ${light ? 'bg-white/10' : 'bg-surface shadow-[inset_0_0_0_1px_var(--color-line)]'}`}>
      <button type="button" aria-pressed={lang === 'en'} onClick={() => setLang('en')} className={`flex h-10 items-center rounded-full px-3 text-[14px] font-semibold leading-none transition-colors ${face('en')}`}>
        EN
      </button>
      <button type="button" aria-pressed={lang === 'ur'} onClick={() => setLang('ur')} className={`flex h-10 items-center rounded-full px-3 text-[14px] font-semibold leading-none transition-colors ${face('ur')}`}>
        <span className="urdu-chip">اردو</span>
      </button>
    </div>
  );
}

/** Night mode. Language is a separate control. */
export function NightButton({ light = false }: { light?: boolean }) {
  const { night, toggleNight } = usePrefs();
  const tt = useT();
  const face = light ? 'text-white hover:bg-white/10' : 'text-ink hover:bg-ink/5';
  return (
    <button type="button" onClick={toggleNight} aria-pressed={night} aria-label={night ? tt('dayMode') : tt('nightMode')} className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors ${face}`}>
      {night ? <Sun /> : <Moon />}
    </button>
  );
}

export function Qadam({ n, total }: { n: number; total: number }) {
  const tt = useT();
  const { lang } = usePrefs();
  return <p className={`text-[14px] font-semibold text-muted ${lang === 'ur' ? 'urdu-chip' : ''}`}>{tt('stepCount', { n, total })}</p>;
}
