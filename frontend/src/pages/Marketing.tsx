import { Link } from 'react-router-dom';
import { LangToggle, NightButton } from '../components/Appearance';
import { BrandMark } from '../components/Avatar';
import { useT, useUiLang } from '../prefs';

const frame = 'mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8';

export function Marketing() {
  const tt = useT();
  const urdu = useUiLang() === 'ur';
  const chip = urdu ? 'urdu-chip' : '';

  return (
    <div className="min-h-dvh bg-cotton text-ink">
      <header className="sticky top-0 z-30 border-b border-line bg-surface">
        <div className={`${frame} flex h-16 items-center gap-3`}>
          <Link to="/" className="flex items-center gap-2 font-semibold">
            <BrandMark />
            <span>SkillPilot</span>
          </Link>
          <nav className={`hidden flex-1 items-center justify-center gap-6 text-[15px] lg:flex ${chip}`}>
            <a href="#how" className="hover:text-indigo">{tt('navHow')}</a>
            <a href="#owners" className="hover:text-indigo">{tt('navOwners')}</a>
            <a href="#video" className="hover:text-indigo">{tt('navVideoNav')}</a>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <LangToggle />
            <NightButton />
            <Link to="/login" className={`hidden min-h-11 items-center px-3 text-[15px] font-semibold sm:inline-flex ${chip}`}>
              {tt('logIn')}
            </Link>
            <Link to="/register/owner" className="hidden min-h-12 items-center whitespace-nowrap rounded-lg bg-indigo px-4 text-[16px] font-semibold text-white hover:bg-indigo-deep sm:inline-flex">
              <span className={chip}>{tt('ctaRegister')}</span>
            </Link>
          </div>
        </div>
      </header>

      <main className={`${frame} space-y-8 py-8 lg:py-12`}>
        <section className="overflow-hidden rounded-lg bg-[#1c1917] text-[#f3efe6] shadow-[inset_0_0_0_1px_rgba(243,239,230,0.16)]">
          <div className="flex items-end justify-between gap-6 px-5 pb-6 pt-7 sm:px-8">
            <div className="min-w-0 max-w-3xl">
              <p className={urdu ? 'text-[16px] text-[#f3efe6]/80' : 'text-[12px] font-semibold uppercase tracking-[0.14em] text-[#f3efe6]/70'}>SkillPilot</p>
              <h1 className="tight-urdu mt-3 text-[34px] font-semibold leading-tight sm:text-[48px]">{tt('heroTitle')}</h1>
              <p className="mt-3 max-w-xl text-[17px] leading-snug text-[#f3efe6]/80">{tt('heroLine')}</p>
            </div>
            <svg aria-hidden width="88" height="100" viewBox="0 0 64 72" className="hidden shrink-0 sm:block">
              <rect x="6" y="16" width="32" height="46" fill="none" stroke="#f3efe6" strokeWidth="1.4" opacity="0.45" />
              <rect x="22" y="8" width="34" height="46" fill="#7a2e2a" />
              <path d="M22 8h34v9H22z" fill="#f3efe6" />
            </svg>
          </div>
          <div className="ajrak-band" />
        </section>

        <section className="rounded-lg border border-line bg-surface p-6 sm:p-8">
          <h2 className="text-[22px] font-semibold">{tt('ctaRegister')}</h2>
          <p className="mt-2 max-w-2xl text-muted">{tt('registerHint')}</p>
          <Link to="/register/owner" className="mt-5 inline-flex min-h-14 w-full items-center justify-center rounded-lg bg-indigo px-6 text-[18px] font-semibold text-white hover:bg-indigo-deep sm:w-auto sm:min-w-80">
            <span className={chip}>{tt('ctaRegister')}</span>
          </Link>
          <p className="mt-4 text-[15px]">
            <Link to="/login" className="font-semibold text-indigo">
              {tt('logIn')}
            </Link>
          </p>
        </section>

        <section id="how">
          <h2 className="text-[22px] font-semibold">{tt('howTitle')}</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            <article id="owners" className="flex h-full flex-col rounded-lg border border-line bg-surface p-6">
              <p className="text-[13px] font-semibold text-muted">01</p>
              <h3 className="mt-3 text-[20px] font-semibold">{tt('stepUploadTitle')}</h3>
              <p className="mt-2 text-muted">{tt('stepUploadBody')}</p>
            </article>
            <article className="flex h-full flex-col rounded-lg border border-line bg-surface p-6">
              <p className="text-[13px] font-semibold text-muted">02</p>
              <h3 className="mt-3 text-[20px] font-semibold">{tt('stepGenerateTitle')}</h3>
              <p className="mt-2 text-muted">{tt('stepGenerateBody')}</p>
            </article>
            <article id="video" className="flex h-full flex-col rounded-lg border border-line bg-surface p-6 md:col-span-2 lg:col-span-1">
              <p className="text-[13px] font-semibold text-muted">03</p>
              <h3 className="mt-3 text-[20px] font-semibold">{tt('stepCameraTitle')}</h3>
              <p className="mt-2 text-muted">{tt('stepCameraBody')}</p>
            </article>
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-surface">
        <div className={`${frame} grid gap-8 py-12 sm:grid-cols-2 lg:grid-cols-4`}>
          <div>
            <BrandMark />
            <p className="mt-3 font-semibold">SkillPilot</p>
          </div>
          <div>
            <p className="text-[13px] font-semibold text-muted">{tt('footerProduct')}</p>
            <a href="#how" className="mt-2 block min-h-11">{tt('navHow')}</a>
            <a href="#video" className="block min-h-11">{tt('navVideoNav')}</a>
          </div>
          <div>
            <p className="text-[13px] font-semibold text-muted">{tt('footerStart')}</p>
            <Link to="/register/owner" className="mt-2 block min-h-11 font-semibold text-indigo">{tt('ctaRegister')}</Link>
          </div>
          <div>
            <p className="text-[13px] font-semibold text-muted">{tt('footerAccount')}</p>
            <Link to="/login" className="mt-2 block min-h-11">{tt('logIn')}</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
