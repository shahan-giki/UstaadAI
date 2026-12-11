import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api/endpoints';
import { LangToggle, NightButton } from '../components/Appearance';
import { BrandMark } from '../components/Avatar';
import { useT, useUiLang } from '../prefs';

const frame = 'mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8';

export function Marketing() {
  const tt = useT();
  const lang = useUiLang();
  const nav = useNavigate();
  const qc = useQueryClient();
  const demo = useMutation({
    mutationFn: () => api.login('owner@sample.pk', 'Owner@123'),
    onSuccess: ({ user }) => {
      qc.setQueryData(['me'], user);
      nav('/owner', { replace: true });
    },
  });
  const urdu = lang === 'ur';

  return (
    <div className="min-h-dvh bg-cotton text-ink">
      <header className="sticky top-0 z-30 border-b border-line bg-surface/95 backdrop-blur">
        <div className={`${frame} flex h-16 items-center gap-3`}>
          <Link to="/" className="flex items-center gap-2 font-semibold">
            <BrandMark />
            <span>SkillPilot</span>
          </Link>
          <nav className={`hidden flex-1 items-center justify-center gap-6 text-[15px] lg:flex ${urdu ? 'urdu-chip' : ''}`}>
            <a href="#how" className="hover:text-indigo">{tt('navHow')}</a>
            <a href="#owners" className="hover:text-indigo">{tt('navOwners')}</a>
            <a href="#video" className="hover:text-indigo">{tt('navVideoNav')}</a>
            <a href="#demo" className="hover:text-indigo">{tt('navDemo')}</a>
          </nav>
          <div className="ml-auto flex items-center gap-1">
            <LangToggle />
            <NightButton />
            <Link to="/login" className="hidden min-h-11 items-center px-3 text-[15px] font-semibold sm:inline-flex">
              {tt('logIn')}
            </Link>
            <Link to="/register/owner" className="inline-flex min-h-11 items-center whitespace-nowrap rounded-lg bg-indigo px-3 text-[14px] font-semibold text-white sm:text-[15px]">
              <span className={urdu ? 'urdu-chip' : ''}>{tt('ctaRegister')}</span>
            </Link>
          </div>
        </div>
        <nav className={`${frame} flex gap-4 overflow-x-auto border-t border-line py-2 text-[14px] lg:hidden`}>
          <a href="#how" className="shrink-0">{tt('navHow')}</a>
          <a href="#owners" className="shrink-0">{tt('navOwners')}</a>
          <a href="#video" className="shrink-0">{tt('navVideoNav')}</a>
          <a href="#demo" className="shrink-0">{tt('navDemo')}</a>
          <Link to="/login" className="shrink-0 font-semibold">{tt('logIn')}</Link>
        </nav>
      </header>

      <main>
        <section className={`${frame} grid items-center gap-10 py-14 lg:grid-cols-2 lg:py-20`}>
          <div>
            <h1 className="max-w-[16ch] text-[40px] font-semibold leading-[1.15] tracking-tight sm:text-[52px]">{tt('heroTitle')}</h1>
            <p className="mt-4 max-w-xl text-[18px] text-muted">{tt('heroLine')}</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/register/owner" className="inline-flex min-h-12 items-center justify-center rounded-lg bg-indigo px-5 font-semibold text-white">
                {tt('ctaRegister')}
              </Link>
              <button type="button" onClick={() => demo.mutate()} disabled={demo.isPending} className="inline-flex min-h-12 items-center justify-center rounded-lg border border-ink px-5 font-semibold disabled:opacity-55">
                {tt('ctaDemo')}
              </button>
            </div>
            {demo.isError && <p className="mt-3 text-[14px] text-lal">{(demo.error as Error).message}</p>}
          </div>
          <div className="rounded-lg border border-line bg-surface p-4 shadow-[0_20px_50px_rgba(28,25,23,0.06)]" aria-hidden>
            <div className="overflow-hidden rounded-lg bg-[#1c1917] p-5 text-[#f3efe6]">
              <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#f3efe6]/70">Today</p>
              <p className="mt-2 text-[26px] font-semibold leading-tight">Customer wants 20% off four suits</p>
              <p className="mt-2 text-[15px] text-[#f3efe6]/75">One situation. A few replies. Your rules.</p>
              <div className="mt-4 h-1 w-full bg-[#7a2e2a]" />
            </div>
            <div className="mt-4 rounded-lg border border-line p-4">
              <p className="text-[13px] font-semibold text-muted">Start here</p>
              <p className="mt-1 font-semibold">Nadia is at the counter</p>
              <div className="mt-4 h-12 rounded-lg bg-indigo" />
            </div>
          </div>
        </section>

        <section id="how" className={`${frame} pb-16`}>
          <h2 className="text-[28px] font-semibold">{tt('howTitle')}</h2>
          <div className="mt-6 grid gap-4 lg:grid-cols-4">
            <article id="owners" className="rounded-lg border border-line bg-surface p-6 lg:col-span-2">
              <p className="text-[13px] font-semibold text-muted">01</p>
              <h3 className="mt-3 text-[24px] font-semibold">{tt('stepUploadTitle')}</h3>
              <p className="mt-2 max-w-md text-muted">{tt('stepUploadBody')}</p>
            </article>
            <article className="rounded-lg border border-line bg-surface p-6 lg:col-span-2">
              <p className="text-[13px] font-semibold text-muted">02</p>
              <h3 className="mt-3 text-[20px] font-semibold">{tt('stepGenerateTitle')}</h3>
              <p className="mt-2 text-muted">{tt('stepGenerateBody')}</p>
            </article>
            <article id="video" className="rounded-lg border border-line bg-[#1c1917] p-6 text-[#f3efe6] lg:col-span-2">
              <p className="text-[13px] font-semibold text-[#f3efe6]/70">03</p>
              <h3 className="mt-3 text-[20px] font-semibold">{tt('stepCameraTitle')}</h3>
              <p className="mt-2 text-[#f3efe6]/80">{tt('stepCameraBody')}</p>
            </article>
          </div>
        </section>

        <section id="demo" className={`${frame} pb-20`}>
          <div className="flex flex-col items-start justify-between gap-4 rounded-lg border border-line bg-surface p-6 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-[22px] font-semibold">{tt('ctaDemo')}</h2>
              <p className="mt-1 text-muted">{tt('sampleBadge')}</p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Link to="/login" className="inline-flex min-h-12 items-center justify-center rounded-lg border border-line px-5 font-semibold">
                {tt('logIn')}
              </Link>
              <Link to="/register/owner" className="inline-flex min-h-12 items-center justify-center rounded-lg bg-indigo px-5 font-semibold text-white">
                {tt('ctaRegister')}
              </Link>
            </div>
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
            <Link to="/register/owner" className="mt-2 block min-h-11">{tt('ctaRegister')}</Link>
            <button type="button" onClick={() => demo.mutate()} className="block min-h-11 text-start">{tt('ctaDemo')}</button>
          </div>
          <div>
            <p className="text-[13px] font-semibold text-muted">{tt('footerAccount')}</p>
            <Link to="/login" className="mt-2 block min-h-11">{tt('logIn')}</Link>
            <Link to="/register/owner" className="block min-h-11">{tt('regOwner')}</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
