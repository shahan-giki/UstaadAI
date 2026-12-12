import { isUrduScript } from '../i18n/strings';

/** The one picture on a screen: what this visit is for, on a deep-space panel. */
export function Banner({ kicker, title, line }: { kicker: string; title: string; line: string }) {
  const urdu = isUrduScript(kicker) || isUrduScript(title);
  return (
    <section className="space-hero rounded-xl">
      <span className="orb orb-a" />
      <span className="orb orb-b" />
      <div className="flex items-end justify-between gap-3 px-5 pb-5 pt-6">
        <div className="min-w-0">
          <p className={urdu ? 'text-[15px] text-[#f8fafc]/80' : 'text-[12px] font-semibold uppercase tracking-[0.14em] text-[#f8fafc]/70'}>{kicker}</p>
          <h1 className="tight-urdu mt-2 text-[26px] font-semibold leading-tight">{title}</h1>
          {line && <p className="mt-2 max-w-[28ch] text-[15px] leading-snug text-[#f8fafc]/80">{line}</p>}
        </div>
        <svg aria-hidden width="64" height="64" viewBox="0 0 64 64" className="shrink-0">
          <circle cx="32" cy="32" r="26" fill="none" stroke="#334155" strokeWidth="1.5" />
          <circle cx="32" cy="32" r="17" fill="#0369a1" />
          <path d="M26 25v7a6 6 0 0 0 12 0v-7" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="54" cy="18" r="2.5" fill="#38bdf8" />
        </svg>
      </div>
      <div className="ajrak-band" />
    </section>
  );
}
