import { Link, NavLink, Outlet, useLocation, useMatch } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/endpoints';
import { useLogout, useMe } from '../auth';
import { LangToggle, NightButton } from './Appearance';
import { Avatar, BrandMark } from './Avatar';
import { HelpButton } from './HelpChat';
import { shortLabel } from '../i18n/present';
import { portal } from '../portal';
import { useT, useUiLang } from '../prefs';

const I = {
  home: <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  doc: <path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6" />,
  cards: <path d="M4 5h12v14H4zM8 3h12v14" />,
  people: <path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-4 3-6 7-6s7 2 7 6M17 11a3 3 0 1 0 0-6M22 21c0-3-2-5-5-5.5" />,
  chat: <path d="M4 5h16v11H9l-5 4z" />,
  globe: <path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" />,
  gear: <path d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM19.4 15a7.8 7.8 0 0 0 .1-2l2-1.2-2-3.4-2.3.6a8 8 0 0 0-1.7-1L15 5h-6l-.5 2.9a8 8 0 0 0-1.7 1L4.5 8.4l-2 3.4L4.5 13a7.8 7.8 0 0 0 .1 2l-2 1.2 2 3.4 2.3-.6a8 8 0 0 0 1.7 1L9 23h6l.5-2.9a8 8 0 0 0 1.7-1l2.3.6 2-3.4z" />,
  book: <path d="M4 5h7a3 3 0 0 1 3 3v12H7a3 3 0 0 0-3 3zM20 5h-7a3 3 0 0 0-3 3v12h7a3 3 0 0 1 3 3z" />,
};
const Icon = ({ d }: { d: React.ReactNode }) => (
  <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
    {d}
  </svg>
);

const ownerNav = [
  { to: '/owner', label: 'navDecisions' as const, icon: <Icon d={I.home} /> },
  { to: '/owner/policies', label: 'navRules' as const, icon: <Icon d={I.doc} /> },
  { to: '/owner/scenarios', label: 'navScenarios' as const, icon: <Icon d={I.cards} /> },
  { to: '/owner/employees', label: 'navStaff' as const, icon: <Icon d={I.people} /> },
  { to: '/owner/settings', label: 'navSettings' as const, icon: <Icon d={I.gear} /> },
];
const employeeNav = [
  { to: '/app', label: 'navPractice' as const, icon: <Icon d={I.chat} /> },
  { to: '/app/rules', label: 'navRulebook' as const, icon: <Icon d={I.book} /> },
  { to: '/app/english', label: 'navEnglish' as const, icon: <Icon d={I.globe} /> },
];

export function Shell() {
  const me = useMe().data;
  const business = useQuery({ queryKey: ['business'], queryFn: api.business, enabled: !!me });
  const scenarios = useQuery({ queryKey: ['scenarios'], queryFn: () => api.scenarios(), enabled: me?.role === 'owner' });
  const previewing = useMatch('/owner/preview');
  const location = useLocation();
  const logout = useLogout();
  const tt = useT();
  const lang = useUiLang();
  const shop = business.data?.business;
  const view = me
    ? portal({
        role: me.role,
        preview: Boolean(previewing),
        scenarios: scenarios.data ? scenarios.data.scenarios.length : 1,
        policies: shop?.policy_count ?? 0,
      })
    : null;
  const nav = !view || view.kind === 'preview' ? [] : view.kind === 'owner' ? ownerNav : view.rulebook ? employeeNav : employeeNav.filter((item) => item.to !== '/app/rules');
  const role = view?.kind === 'owner' ? tt('roleOwner') : tt('navStaff');

  return (
    <div className="min-h-dvh bg-cotton lg:grid lg:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="hidden border-e border-line bg-surface lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col">
        <div className="border-b border-line">
          <div className="flex h-16 items-center gap-3 px-4">
            {shop?.logo_url ? <img src={shop.logo_url} alt="" className="h-9 w-9 shrink-0 rounded-md object-cover" /> : <BrandMark className="h-9 w-9 shrink-0" />}
            <div className="min-w-0">
              {shop ? <p className="truncate text-[16px] font-semibold leading-tight">{shortLabel(shop.name)}</p> : <span className="block h-4 w-28 animate-pulse rounded bg-line" />}
              <p className="text-[13px] leading-tight text-muted">{role}</p>
            </div>
          </div>
        </div>
        <nav className="flex flex-1 flex-col gap-1 px-3 pt-4">
          {nav.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.to === '/owner' || n.to === '/app'} className={({ isActive }) => `flex min-h-12 items-center gap-3 rounded-xl px-3 text-[15px] transition-all duration-200 ${isActive ? 'bg-ink font-semibold text-white' : 'text-muted hover:bg-indigo-soft hover:text-ink'}`}>
              {n.icon}
              <span className={lang === 'ur' ? 'urdu-chip' : ''}>{tt(n.label)}</span>
            </NavLink>
          ))}
        </nav>
        <p className="flex items-center gap-2 px-5 py-4 font-display text-[13px] font-semibold text-muted">
          <BrandMark className="h-5 w-5" /> UstaadAI
        </p>
      </aside>
      <div className="flex min-h-dvh min-w-0 flex-col">
      {view?.kind === 'preview' && (
        <div className="bg-ink text-white">
          <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6 lg:px-8">
            <p className="text-[15px] font-semibold">{tt('previewBanner')}</p>
            <Link to={view.back} className="inline-flex min-h-11 items-center font-semibold underline">
              {tt('backOwner')}
            </Link>
          </div>
        </div>
      )}
      <header className="glass sticky top-0 z-20 border-b border-line text-ink">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          {/* Shop identity. On desktop the sidebar already shows the shop, so the header shows who is signed in. */}
          <div className="flex min-w-0 items-center gap-3" dir="ltr">
            <span className="lg:hidden">
              {shop?.logo_url ? <img src={shop.logo_url} alt="" className="h-9 w-9 shrink-0 rounded-md object-cover" /> : shop ? <BrandMark className="h-9 w-9 shrink-0" /> : <span className="block h-9 w-9 animate-pulse rounded-md bg-line" />}
            </span>
            <div className="min-w-0">
              <p className="truncate text-[16px] font-semibold leading-tight lg:hidden">{shop ? shortLabel(shop.name) : <span className="block h-5 w-32 animate-pulse rounded bg-line" />}</p>
              <p className="flex min-w-0 items-center gap-2 text-[14px] leading-tight text-muted lg:text-[15px] lg:text-ink">
                <span className="truncate">{me ? shortLabel(me.name) : ''}</span>
                <span className="hidden shrink-0 rounded-full bg-indigo-soft px-2 py-0.5 text-[12px] font-semibold text-indigo sm:inline-block">{role}</span>
              </p>
            </div>
          </div>
          {/* Actions: one row, every control 44px tall. */}
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            {view?.kind === 'owner' && view.addScenarios && (
              <Link to={view.addScenarios} className="btn-glow hidden h-11 items-center rounded-lg bg-indigo px-4 text-[15px] font-semibold text-white hover:bg-indigo-deep md:inline-flex">
                {tt('addScenarios')}
              </Link>
            )}
            {view?.kind === 'owner' && (
              <>
                <Link to={view.preview} className="hidden h-11 items-center rounded-lg px-3 text-[15px] font-semibold text-indigo transition-colors hover:bg-indigo-soft md:inline-flex">
                  {tt('previewStaff')}
                </Link>
                <Link to={view.preview} aria-label={tt('previewStaff')} title={tt('previewStaff')} className="inline-flex h-11 w-11 items-center justify-center rounded-full text-indigo transition-colors hover:bg-indigo-soft md:hidden">
                  <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                </Link>
              </>
            )}
            <LangToggle />
            <NightButton />
            <HelpButton icon />
            <span className="hidden sm:inline-flex">
              <Avatar name={me?.name ?? ''} src={me?.photo_url} className="h-10 w-10" />
            </span>
            <button type="button" onClick={() => logout.mutate()} aria-label={tt('logout')} className="inline-flex h-11 min-w-11 items-center justify-center rounded-lg border border-line px-2 text-[15px] font-semibold transition-colors hover:border-indigo hover:text-indigo sm:px-4">
              <span className="hidden sm:inline">{tt('logout')}</span>
              <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="sm:hidden">
                <path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 17l5-5-5-5M15 12H3" />
              </svg>
            </button>
          </div>
        </div>
      </header>
      <main className={`mx-auto w-full max-w-7xl flex-1 px-4 pt-6 sm:px-6 lg:px-8 ${nav.length > 0 ? 'pb-28 lg:pb-10' : 'pb-10'}`}>
        <div key={location.pathname} className="page-enter">
          <Outlet />
        </div>
      </main>
      {nav.length > 0 && <nav className="glass fixed inset-x-0 bottom-0 z-20 border-t border-line/70 pb-[env(safe-area-inset-bottom)] lg:hidden">
        <ul className="flex">
          {nav.map((n) => (
            <li key={n.to} className="flex-1">
              <NavLink
                to={n.to}
                end={n.to === '/owner' || n.to === '/app'}
                className={({ isActive }) => `group flex ${lang === 'ur' ? 'min-h-20' : 'min-h-16'} flex-col items-center justify-center gap-0.5 border-t-2 text-[13px] transition-colors ${isActive ? 'border-indigo font-semibold text-indigo' : 'border-transparent text-muted'}`}
              >
                <span className="rounded-full px-4 py-0.5 transition-colors group-[.active]:bg-indigo-soft">{n.icon}</span>
                <span className={lang === 'ur' ? 'urdu-chip' : ''}>{tt(n.label)}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>}
      </div>
    </div>
  );
}
