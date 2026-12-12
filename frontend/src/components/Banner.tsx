import { isUrduScript } from '../i18n/strings';

/** The one picture on a screen: what this visit is for, on a deep-space panel. */
export function Banner({ kicker, title, line }: { kicker: string; title: string; line: string }) {
  const urdu = isUrduScript(kicker) || isUrduScript(title);
  return (
    <section className="space-hero rounded-2xl shadow-[0_24px_60px_-30px_rgba(109,40,217,0.7)]">
      <span className="orb orb-a" />
      <span className="orb orb-b" />
      <div className="flex items-end justify-between gap-3 px-5 pb-5 pt-6">
        <div className="min-w-0">
          <p className={urdu ? 'text-[15px] text-[#eef0ff]/80' : 'text-[12px] font-semibold uppercase tracking-[0.14em] text-[#eef0ff]/70'}>{kicker}</p>
          <h1 className="tight-urdu mt-2 text-[26px] font-semibold leading-tight">{title}</h1>
          {line && <p className="mt-2 max-w-[28ch] text-[15px] leading-snug text-[#eef0ff]/80">{line}</p>}
        </div>
        <svg aria-hidden width="64" height="64" viewBox="0 0 64 64" className="float-y shrink-0">
          <defs>
            <linearGradient id="bannerGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#a78bfa" />
              <stop offset="1" stopColor="#22d3ee" />
            </linearGradient>
          </defs>
          <circle cx="32" cy="32" r="26" fill="none" stroke="url(#bannerGrad)" strokeWidth="1.5" opacity="0.6" />
          <circle cx="32" cy="32" r="17" fill="url(#bannerGrad)" opacity="0.9" />
          <path d="M26 25v7a6 6 0 0 0 12 0v-7" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="54" cy="18" r="2.5" fill="#a5f3fc" />
        </svg>
      </div>
      <div className="ajrak-band" />
    </section>
  );
}
