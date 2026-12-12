import { Link } from 'react-router-dom';
import { LangToggle, NightButton } from '../components/Appearance';
import { BrandMark } from '../components/Avatar';
import { Reveal } from '../components/Reveal';
import { useT, useUiLang } from '../prefs';

const frame = 'mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8';

const RING_R = 34;
const RING_LEN = 2 * Math.PI * RING_R;
const DEMO_SCORE = 89;

const icon = {
  mic: <path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3" />,
  shield: <path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4" />,
  check: <path d="M4 12a8 8 0 1 0 16 0 8 8 0 0 0-16 0zM8.5 12.5l2.5 2.5 4.5-5" />,
  globe: <path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" />,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
};
const Glyph = ({ d, className = 'h-5 w-5' }: { d: React.ReactNode; className?: string }) => (
  <svg aria-hidden viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    {d}
  </svg>
);

/** An animated, made-up roleplay: customer asks, staff replies, the score ring fills with the matched rule. */
function HeroDemo() {
  const tt = useT();
  return (
    <div className="float-y relative w-full max-w-md rounded-2xl border border-white/10 bg-white/[0.06] p-4 shadow-[0_30px_80px_-30px_rgba(124,58,237,0.6)] backdrop-blur-xl sm:p-5">
      <div className="flex items-center justify-between text-[13px] text-white/70">
        <span className="flex items-center gap-2">
          <span className="live-dot h-2 w-2 rounded-full bg-cyan-300" />
          {tt('mockLive')}
        </span>
        <span className="rounded-full border border-white/15 px-2 py-0.5 text-[11px]">{tt('mockSample')}</span>
      </div>
      <div className="bubble-seq mt-4 space-y-3">
        <div className="max-w-[85%] rounded-2xl rounded-ss-sm bg-white/10 px-4 py-3">
          <p className="text-[12px] font-semibold text-cyan-200">{tt('mockCustomer')}</p>
          <p className="mt-0.5 text-[15px] leading-snug text-white">{tt('mockCustomerLine')}</p>
        </div>
        <div className="ms-auto max-w-[85%] rounded-2xl rounded-se-sm bg-gradient-to-br from-violet-600 to-indigo-deep px-4 py-3">
          <p className="text-[12px] font-semibold text-violet-200">{tt('mockStaff')}</p>
          <p className="mt-0.5 text-[15px] leading-snug text-white">{tt('mockStaffLine')}</p>
        </div>
        <div className="flex items-center gap-4 rounded-xl border border-white/10 bg-black/30 p-3">
          <svg viewBox="0 0 80 80" className="h-16 w-16 shrink-0 -rotate-90" aria-hidden>
            <circle cx="40" cy="40" r={RING_R} fill="none" stroke="rgb(255 255 255 / 0.12)" strokeWidth="7" />
            <circle
              cx="40"
              cy="40"
              r={RING_R}
              fill="none"
              stroke="url(#ringGrad)"
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={RING_LEN}
              strokeDashoffset={RING_LEN * (1 - DEMO_SCORE / 100)}
              className="ring-fill"
              style={{ '--ring-len': `${RING_LEN}` } as React.CSSProperties}
            />
            <defs>
              <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#a78bfa" />
                <stop offset="1" stopColor="#22d3ee" />
              </linearGradient>
            </defs>
          </svg>
          <div className="min-w-0">
            <p className="text-[12px] text-white/60">{tt('mockScore')}</p>
            <p className="font-display text-[26px] font-semibold leading-none text-white">
              {DEMO_SCORE}
              <span className="text-[15px] text-white/50">/100</span>
            </p>
            <p className="mt-1 truncate text-[12px] text-white/70">
              {tt('mockRule')}: <span className="text-cyan-200">“{tt('mockRuleText')}”</span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 px-1" aria-hidden>
          <span className="typing-dot h-1.5 w-1.5 rounded-full bg-white/60" />
          <span className="typing-dot h-1.5 w-1.5 rounded-full bg-white/60" />
          <span className="typing-dot h-1.5 w-1.5 rounded-full bg-white/60" />
        </div>
      </div>
    </div>
  );
}

export function Marketing() {
  const tt = useT();
  const urdu = useUiLang() === 'ur';
  const chip = urdu ? 'urdu-chip' : '';

  const steps = [
    { id: undefined, n: '01', title: tt('stepUploadTitle'), body: tt('stepUploadBody') },
    { id: undefined, n: '02', title: tt('stepGenerateTitle'), body: tt('stepGenerateBody') },
    { id: undefined, n: '03', title: tt('stepCameraTitle'), body: tt('stepCameraBody') },
  ];
  const features = [
    { d: icon.mic, title: tt('featVoiceTitle'), body: tt('featVoiceBody'), wide: true },
    { d: icon.shield, title: tt('featRulesTitle'), body: tt('featRulesBody') },
    { d: icon.check, title: tt('featOwnerTitle'), body: tt('featOwnerBody') },
    { d: icon.globe, title: tt('featEnglishTitle'), body: tt('featEnglishBody'), wide: true },
  ];

  return (
    <div className="min-h-dvh bg-cotton text-ink">
      <header className="glass sticky top-0 z-30 border-b border-line/70">
        <div className={`${frame} flex min-h-16 flex-wrap items-center gap-2 py-2`}>
          <Link to="/" className="flex items-center gap-2 font-display text-[18px] font-semibold">
            <BrandMark />
            <span>UstaadAI</span>
          </Link>
          <nav className={`hidden flex-1 items-center justify-center gap-8 text-[15px] text-muted lg:flex ${chip}`}>
            <a href="#how" className="transition-colors hover:text-ink">{tt('navHow')}</a>
            <a href="#features" className="transition-colors hover:text-ink">{tt('featuresTitle')}</a>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <LangToggle />
            <NightButton />
            <Link to="/login" className={`inline-flex min-h-11 items-center px-2 text-[15px] font-semibold transition-colors hover:text-indigo sm:px-3 ${chip}`}>
              {tt('signIn')}
            </Link>
            <Link to="/register" className="btn-glow hidden min-h-11 items-center whitespace-nowrap rounded-full bg-indigo px-4 text-[15px] font-semibold text-white hover:bg-indigo-deep sm:inline-flex sm:px-5">
              <span className={chip}>{tt('ctaRegister')}</span>
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="space-hero">
          <span className="orb orb-a" />
          <span className="orb orb-b" />
          <span className="orb orb-c" />
          <div className={`${frame} grid items-center gap-12 py-16 sm:py-20 lg:grid-cols-[1.1fr_0.9fr] lg:py-28`}>
            <div className="stagger min-w-0">
              <p className={`inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[13px] text-white/80 ${chip}`}>
                <span className="h-1.5 w-1.5 rounded-full bg-cyan-300" />
                {tt('heroEyebrow')}
              </p>
              <h1 className="tight-urdu mt-5 text-[38px] font-semibold leading-[1.08] sm:text-[54px] lg:text-[62px]">
                <span className="text-gradient">{tt('heroTitle')}</span>
              </h1>
              <p className="mt-5 max-w-xl text-[18px] leading-relaxed text-white/75">{tt('heroLine')}</p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link to="/register" className="btn-glow group inline-flex min-h-14 items-center justify-center gap-2 rounded-full bg-indigo px-7 text-[17px] font-semibold text-white hover:bg-indigo-deep">
                  <span className={chip}>{tt('ctaRegister')}</span>
                  <Glyph d={icon.arrow} className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
                <Link to="/login" className="inline-flex min-h-14 items-center justify-center rounded-full border border-white/25 px-7 text-[17px] font-semibold text-white transition-colors hover:border-white/60 hover:bg-white/5">
                  <span className={chip}>{tt('signIn')}</span>
                </Link>
              </div>
            </div>
            <div className="flex justify-center lg:justify-end">
              <HeroDemo />
            </div>
          </div>
          <div className="ajrak-band" />
        </section>

        {/* How it works */}
        <section id="how" className={`${frame} scroll-mt-20 py-16 sm:py-24`}>
          <Reveal>
            <p className="text-[13px] font-semibold uppercase tracking-[0.16em] text-indigo">{tt('navHow')}</p>
            <h2 className="mt-2 text-[30px] font-semibold sm:text-[38px]">{tt('howTitle')}</h2>
          </Reveal>
          <ol className="relative mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
            <span aria-hidden className="absolute left-0 right-0 top-[38px] hidden h-px bg-gradient-to-r from-transparent via-indigo/40 to-transparent md:block" />
            {steps.map((s, i) => (
              <Reveal as="li" key={s.n} id={s.id} delay={i * 120} className="card-hover relative scroll-mt-24 rounded-2xl border border-line bg-surface p-6">
                <span className="font-display inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-indigo to-cyan text-[16px] font-semibold text-white shadow-[0_10px_24px_-12px_rgba(109,40,217,0.8)]">
                  {s.n}
                </span>
                <h3 className="mt-5 text-[20px] font-semibold">{s.title}</h3>
                <p className="mt-2 text-muted">{s.body}</p>
              </Reveal>
            ))}
          </ol>
        </section>

        {/* Features */}
        <section id="features" className="scroll-mt-20 border-y border-line bg-surface/60 py-16 sm:py-24">
          <div className={frame}>
            <Reveal>
              <h2 className="text-[30px] font-semibold sm:text-[38px]">{tt('featuresTitle')}</h2>
            </Reveal>
            <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
              {features.map((f, i) => (
                <Reveal key={f.title} delay={i * 100} className={`card-hover group rounded-2xl border border-line bg-surface p-6 ${f.wide ? 'md:col-span-2' : ''}`}>
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-soft text-indigo transition-transform duration-300 group-hover:scale-110">
                    <Glyph d={f.d} className="h-6 w-6" />
                  </span>
                  <h3 className="mt-4 text-[20px] font-semibold">{f.title}</h3>
                  <p className="mt-2 max-w-lg text-muted">{f.body}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className={`${frame} py-16 sm:py-24`}>
          <Reveal className="space-hero rounded-3xl px-6 py-12 text-center sm:px-12 sm:py-16">
            <span className="orb orb-a" />
            <span className="orb orb-b" />
            <h2 className="tight-urdu text-[30px] font-semibold sm:text-[40px]">
              <span className="text-gradient">{tt('ctaTitle')}</span>
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-[17px] text-white/75">{tt('ctaBody')}</p>
            <Link to="/register" className="btn-glow group mt-8 inline-flex min-h-14 items-center justify-center gap-2 rounded-full bg-white px-7 text-[17px] font-semibold text-space hover:bg-white">
              <span className={chip}>{tt('ctaRegister')}</span>
              <Glyph d={icon.arrow} className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          </Reveal>
        </section>
      </main>

      <footer className="border-t border-line bg-surface">
        <div className={`${frame} grid gap-8 py-12 sm:grid-cols-2 lg:grid-cols-4`}>
          <div>
            <Link to="/" className="flex items-center gap-2 font-display text-[18px] font-semibold">
              <BrandMark />
              <span>UstaadAI</span>
            </Link>
            <p className="mt-3 max-w-xs text-[15px] text-muted">{tt('footerTag')}</p>
          </div>
          <div>
            <p className="text-[13px] font-semibold uppercase tracking-[0.12em] text-muted">{tt('footerProduct')}</p>
            <a href="#how" className="mt-2 flex min-h-11 items-center transition-colors hover:text-indigo">{tt('navHow')}</a>
            <a href="#features" className="flex min-h-11 items-center transition-colors hover:text-indigo">{tt('featuresTitle')}</a>
          </div>
          <div>
            <p className="text-[13px] font-semibold uppercase tracking-[0.12em] text-muted">{tt('footerStart')}</p>
            <Link to="/register" className="mt-2 flex min-h-11 items-center font-semibold text-indigo">{tt('ctaRegister')}</Link>
          </div>
          <div>
            <p className="text-[13px] font-semibold uppercase tracking-[0.12em] text-muted">{tt('footerAccount')}</p>
            <Link to="/login" className="mt-2 flex min-h-11 items-center transition-colors hover:text-indigo">{tt('signIn')}</Link>
          </div>
        </div>
        <div className={`${frame} border-t border-line py-5 text-[13px] text-muted`}>© 2026 UstaadAI</div>
      </footer>
    </div>
  );
}
