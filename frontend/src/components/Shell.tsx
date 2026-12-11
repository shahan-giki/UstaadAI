import { NavLink, Outlet } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/endpoints';
import { useLogout, useMe } from '../auth';
import { LangToggle, NightButton } from './Appearance';
import { Avatar, BrandMark } from './Avatar';
import { HelpButton } from './HelpChat';
import { SampleDataBadge } from './ui';
import { shortLabel } from '../i18n/present';
import { useT, useUiLang } from '../prefs';

const I = {
  home: <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  doc: <path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6" />,
  cards: <path d="M4 5h12v14H4zM8 3h12v14" />,
  people: <path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-4 3-6 7-6s7 2 7 6M17 11a3 3 0 1 0 0-6M22 21c0-3-2-5-5-5.5" />,
  chat: <path d="M4 5h16v11H9l-5 4z" />,
  globe: <path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" />,
  gear: <path d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM19.4 15a7.8 7.8 0 0 0 .1-2l2-1.2-2-3.4-2.3.6a8 8 0 0 0-1.7-1L15 5h-6l-.5 2.9a8 8 0 0 0-1.7 1L4.5 8.4l-2 3.4L4.5 13a7.8 7.8 0 0 0 .1 2l-2 1.2 2 3.4 2.3-.6a8 8 0 0 0 1.7 1L9 23h6l.5-2.9a8 8 0 0 0 1.7-1l2.3.6 2-3.4z" />,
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
  { to: '/app/english', label: 'navEnglish' as const, icon: <Icon d={I.globe} /> },
];

export function Shell() {
  const me = useMe().data;
  const business = useQuery({ queryKey: ['business'], queryFn: api.business, enabled: !!me });
  const logout = useLogout();
  const tt = useT();
  const lang = useUiLang();
  const nav = me?.role === 'owner' ? ownerNav : employeeNav;

  const shop = business.data?.business;
  const role = me?.role === 'owner' ? tt('roleOwner') : tt('navStaff');

  return (
    <div className="min-h-dvh bg-cotton lg:grid lg:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="hidden border-e border-line bg-surface lg:flex lg:flex-col">
        <div className="flex items-center gap-2 px-4 py-5">
          {shop?.logo_url ? <img src={shop.logo_url} alt="" className="h-9 w-9 rounded-md object-cover" /> : <BrandMark className="h-9 w-9" />}
          <div className="min-w-0">
            {shop ? <p className="truncate font-semibold">{shortLabel(shop.name)}</p> : <span className="block h-4 w-28 animate-pulse rounded bg-line" />}
            <p className="text-[13px] text-muted">{role}</p>
          </div>
        </div>
        <nav className="flex flex-1 flex-col gap-1 px-3">
          {nav.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.to === '/owner' || n.to === '/app'} className={({ isActive }) => `flex min-h-12 items-center gap-3 rounded-lg px-3 text-[15px] ${isActive ? 'bg-ink font-semibold text-cotton' : 'text-ink hover:bg-cotton'}`}>
              {n.icon}
              <span className={lang === 'ur' ? 'urdu-chip' : ''}>{tt(n.label)}</span>
            </NavLink>
          ))}
        </nav>
      </aside>
      <div className="flex min-h-dvh min-w-0 flex-col">
      <header className="sticky top-0 z-20 border-b border-line bg-surface text-ink">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3" dir="ltr">
            {shop?.logo_url ? <img src={shop.logo_url} alt="" className="h-9 w-9 rounded-md object-cover lg:hidden" /> : <span className="lg:hidden">{shop ? <BrandMark className="h-9 w-9" /> : <span className="block h-9 w-9 animate-pulse rounded-md bg-line" />}</span>}
            <div className="min-w-0">
              {shop ? <p className="truncate text-[17px] font-semibold leading-tight">{shortLabel(shop.name)}</p> : <span className="block h-5 w-36 animate-pulse rounded bg-line" />}
              <p className="text-[14px] leading-tight text-muted">{me ? shortLabel(me.name) : ''} · {role}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <LangToggle />
            <NightButton />
            <HelpButton icon />
            <Avatar name={me?.name ?? ''} src={me?.photo_url} />
            <button onClick={() => logout.mutate()} aria-label={tt('logout')} className="flex min-h-11 min-w-11 items-center justify-center rounded-full text-ink hover:bg-ink/5">
              <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 6H6a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" />
                <path d="M10 12h10M16 8l4 4-4 4" />
              </svg>
            </button>
          </div>
        </div>
      </header>
      {shop?.is_sample && (
        <div className="border-b border-line bg-surface">
          <div className="mx-auto w-full max-w-7xl px-4 py-2 sm:px-6 lg:px-8">
            <SampleDataBadge />
          </div>
        </div>
      )}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-28 pt-6 sm:px-6 lg:px-8 lg:pb-10">
        <Outlet />
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
        <ul className="flex">
          {nav.map((n) => (
            <li key={n.to} className="flex-1">
              <NavLink
                to={n.to}
                end={n.to === '/owner' || n.to === '/app'}
                className={({ isActive }) => `flex ${lang === 'ur' ? 'min-h-20' : 'min-h-16'} flex-col items-center justify-center gap-0.5 border-t-2 text-[13px] ${isActive ? 'border-ink font-semibold text-ink' : 'border-transparent text-muted'}`}
              >
                <span className="px-4 py-0.5">{n.icon}</span>
                <span className={lang === 'ur' ? 'urdu-chip' : ''}>{tt(n.label)}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      </div>
    </div>
  );
}
