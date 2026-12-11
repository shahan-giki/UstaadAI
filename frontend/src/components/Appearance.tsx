import { localNum, usePrefs, useSetUiLang, useT } from '../prefs';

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

/** Night mode, and the control that switches the whole website between Urdu and Roman Urdu. */
export function Appearance({ light = false }: { light?: boolean }) {
  const { night, toggleNight, lang } = usePrefs();
  const setLang = useSetUiLang();
  const tt = useT();
  const toRoman = lang === 'ur';
  const face = light ? 'text-white hover:bg-white/10' : 'text-indigo hover:bg-indigo-soft';

  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={() => setLang(toRoman ? 'roman_ur' : 'ur')}
        aria-label={toRoman ? tt('switchToRoman') : tt('switchToUrdu')}
        className={`rounded-full px-3 font-semibold ${face} ${toRoman ? 'min-h-11 text-[15px]' : 'min-h-14'}`}
      >
        {toRoman ? 'Roman' : <span className="urdu-label">اردو</span>}
      </button>
      <button type="button" onClick={toggleNight} aria-pressed={night} aria-label={night ? tt('dayMode') : tt('nightMode')} className={`flex min-h-11 min-w-11 items-center justify-center rounded-full ${face}`}>
        {night ? <Sun /> : <Moon />}
      </button>
    </div>
  );
}

export function Qadam({ n, total }: { n: number; total: number }) {
  const { lang } = usePrefs();
  const label = lang === 'ur' ? `قدم ${localNum(n, lang)} / ${localNum(total, lang)}` : `Qadam ${n} / ${total}`;
  return <p className={`font-semibold text-[#7a5306] ${lang === 'ur' ? 'urdu text-[16px]' : 'text-[14px]'}`}>{label}</p>;
}
