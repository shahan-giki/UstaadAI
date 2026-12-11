import { isUrduScript } from '../i18n/strings';

/** The one picture on a screen: what this visit is for, then the cloth mark. */
export function Banner({ kicker, title, line }: { kicker: string; title: string; line: string }) {
  const urdu = isUrduScript(kicker) || isUrduScript(title);
  return (
    <section className="overflow-hidden rounded-lg bg-[#1c1917] text-[#f3efe6] shadow-[inset_0_0_0_1px_rgba(243,239,230,0.16)]">
      <div className="flex items-end justify-between gap-3 px-4 pb-4 pt-5">
        <div className="min-w-0">
          <p className={urdu ? 'text-[15px] text-[#f3efe6]/80' : 'text-[12px] font-semibold uppercase tracking-[0.14em] text-[#f3efe6]/70'}>{kicker}</p>
          <h1 className="tight-urdu mt-2 text-[26px] font-semibold leading-tight">{title}</h1>
          {line && <p className="mt-2 max-w-[28ch] text-[15px] leading-snug text-[#f3efe6]/80">{line}</p>}
        </div>
        <svg aria-hidden width="64" height="72" viewBox="0 0 64 72" className="shrink-0">
          <rect x="6" y="16" width="32" height="46" fill="none" stroke="#f3efe6" strokeWidth="1.4" opacity="0.45" />
          <rect x="22" y="8" width="34" height="46" fill="#7a2e2a" />
          <path d="M22 8h34v9H22z" fill="#f3efe6" />
        </svg>
      </div>
      <div className="ajrak-band" />
    </section>
  );
}
