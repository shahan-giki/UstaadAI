import { NavLink, Outlet } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/endpoints';
import { useLogout, useMe } from '../auth';
import { LangToggle, NightButton } from './Appearance';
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

  return (
    <div className="mx-auto flex min-h-dvh max-w-[480px] flex-col bg-cotton shadow-[0_0_0_1px_var(--color-line)]">
      <header className="sticky top-0 z-20 bg-indigo text-white">
        <div className="ajrak-band" />
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <div className="min-w-0" dir="ltr">
            <p className="text-[17px] font-semibold leading-tight">{business.data ? shortLabel(business.data.business.name) : 'SkillPilot'}</p>
            <p className="text-[14px] leading-tight text-white/75">
              {me ? shortLabel(me.name) : ''} · {me?.role === 'owner' ? tt('roleOwner') : tt('navStaff')}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <LangToggle light />
            <NightButton light />
            <HelpButton light icon />
            <button onClick={() => logout.mutate()} aria-label={tt('logout')} className="flex min-h-11 min-w-11 items-center justify-center rounded-full text-white/85 hover:bg-white/10">
              <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 6H6a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" />
                <path d="M10 12h10M16 8l4 4-4 4" />
              </svg>
            </button>
          </div>
        </div>
      </header>
      {business.data?.business.is_sample && (
        <div className="border-b border-line bg-surface px-4 py-2">
          <SampleDataBadge />
        </div>
      )}
      <main className="flex-1 px-4 pb-28 pt-4">
        <Outlet />
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-20 mx-auto max-w-[480px] border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]">
        <ul className="flex">
          {nav.map((n) => (
            <li key={n.to} className="flex-1">
              <NavLink
                to={n.to}
                end={n.to === '/owner' || n.to === '/app'}
                className={({ isActive }) => `flex ${lang === 'ur' ? 'min-h-20' : 'min-h-16'} flex-col items-center justify-center gap-0.5 text-[13px] ${isActive ? 'font-semibold text-indigo' : 'text-muted'}`}
              >
                {({ isActive }) => (
                  <>
                    <span className={`rounded-full px-4 py-0.5 ${isActive ? 'bg-indigo-soft' : ''}`}>{n.icon}</span>
                    <span className={lang === 'ur' ? 'urdu-chip' : ''}>{tt(n.label)}</span>
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
