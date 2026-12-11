import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Qadam } from './Appearance';
import { usePrefs, useT } from '../prefs';

function useOpen(key: string) {
  const storageKey = `sp-guide-${key}`;
  const [open, setOpen] = useState(() => {
    try {
      return sessionStorage.getItem(storageKey) !== 'off';
    } catch {
      return true;
    }
  });
  const dismiss = () => {
    try {
      sessionStorage.setItem(storageKey, 'off');
    } catch {
      /* private mode */
    }
    setOpen(false);
  };
  const show = () => {
    try {
      sessionStorage.removeItem(storageKey);
    } catch {
      /* private mode */
    }
    setOpen(true);
  };
  return { open, dismiss, show };
}

export function StepLabel({ n, children }: { n: number; children: string }) {
  return (
    <p className="mb-2 flex items-center gap-2 text-[15px] font-semibold text-indigo">
      <span aria-hidden className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo text-[14px] text-white">
        {n}
      </span>
      <span className={/[\u0600-\u06FF]/.test(children) ? 'urdu-label' : ''}>{children}</span>
    </p>
  );
}

function Hide({ onClick, label }: { onClick: () => void; label: string }) {
  const urdu = /[\u0600-\u06FF]/.test(label);
  return (
    <button type="button" onClick={onClick} className={`shrink-0 px-2 font-semibold text-indigo ${urdu ? 'urdu-label min-h-14' : 'min-h-11 text-[14px]'}`}>
      {label}
    </button>
  );
}

/** Numbered path. The current step is filled; the rest stay visible so the next action is never a guess. */
export function OwnerJourney({
  pending,
  approved,
  awaiting,
  onLogout,
  place = 'home',
}: {
  pending: number;
  approved: number;
  awaiting: number;
  onLogout: () => void;
  place?: 'home' | 'scenarios';
}) {
  const { open, dismiss, show } = useOpen('owner');
  const tt = useT();
  const { lang } = usePrefs();
  // Confirm Ready beats approval, approval beats practice, practice beats generating more.
  const current = awaiting > 0 ? 4 : pending > 0 ? 2 : approved > 0 ? 3 : 1;
  const onScenarios = place === 'scenarios';
  if (!open) {
    return (
      <button type="button" onClick={show} className={`text-[15px] font-semibold text-indigo ${lang === 'ur' ? 'urdu-label min-h-14' : 'min-h-11'}`}>
        {tt('guideShow')}
      </button>
    );
  }

  const steps = [
    {
      n: 1,
      title: tt('stepGenerate'),
      body: onScenarios ? tt('stepGenerateHere') : tt('stepGenerateHome'),
      action: onScenarios ? undefined : { label: tt('openScenarios'), to: '/owner/scenarios' as const },
    },
    {
      n: 2,
      title: tt('stepApprove'),
      body: pending > 0 ? tt('stepApprovePending', { n: pending, where: onScenarios ? tt('approveWhereHere') : tt('approveWhereLink') }) : tt('stepApproveEmpty'),
      action: onScenarios ? undefined : { label: tt('stepApprove'), to: '/owner/scenarios' as const },
    },
    {
      n: 3,
      title: tt('stepPractice'),
      body: tt('stepPracticeBody'),
      action: { label: tt('stepPracticeAction'), onClick: onLogout },
    },
    {
      n: 4,
      title: tt('stepReady'),
      body: awaiting > 0 ? tt('stepReadyNow') : tt('stepReadyLater'),
    },
  ];

  return (
    <section aria-labelledby="owner-journey" className="rounded-2xl border border-haldi bg-haldi-soft p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <Qadam n={current} total={4} />
          <h2 id="owner-journey" className="text-[18px] font-semibold">
            {tt('ownerGuideTitle')}
          </h2>
        </div>
        <Hide onClick={dismiss} label={tt('guideHide')} />
      </div>
      <ol className="mt-3 flex gap-1" aria-hidden>
        {steps.map((s) => (
          <li key={s.n} className={`h-1.5 flex-1 rounded-full ${s.n <= current ? 'bg-indigo' : 'bg-ink/25'}`} />
        ))}
      </ol>
      <ol className="mt-3 space-y-2">
        {steps.map((s) => {
          const on = s.n === current;
          return (
            <li key={s.n} className={`rounded-xl p-3 ${on ? 'bg-surface' : ''}`} aria-current={on ? 'step' : undefined}>
              <p className={`font-semibold ${on ? 'text-ink' : 'text-muted'}`}>
                {s.n}. {s.title}
              </p>
              {on && <p className="mt-1 text-[16px]">{s.body}</p>}
              {on && s.action?.to && (
                <Link to={s.action.to} className="mt-3 inline-flex min-h-12 items-center justify-center rounded-xl bg-indigo px-4 font-semibold text-white">
                  {s.action.label}
                </Link>
              )}
              {on && s.action?.onClick && (
                <button type="button" onClick={s.action.onClick} className="mt-3 inline-flex min-h-12 items-center justify-center rounded-xl bg-indigo px-4 font-semibold text-white">
                  {s.action.label}
                </button>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export function StaffJourney() {
  const { open, dismiss, show } = useOpen('staff');
  const tt = useT();
  const { lang } = usePrefs();
  if (!open) {
    return (
      <button type="button" onClick={show} className={`text-[15px] font-semibold text-indigo ${lang === 'ur' ? 'urdu-label min-h-14' : 'min-h-11'}`}>
        {tt('guideShow')}
      </button>
    );
  }
  return (
    <section aria-labelledby="staff-journey" className="rounded-2xl border border-haldi bg-haldi-soft p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <Qadam n={3} total={3} />
          <h2 id="staff-journey" className="text-[18px] font-semibold">
            {tt('staffGuideTitle')}
          </h2>
        </div>
        <Hide onClick={dismiss} label={tt('guideHide')} />
      </div>
      <ol className="mt-3 flex gap-1" aria-hidden>
        <li className="h-1.5 flex-1 rounded-full bg-indigo" />
        <li className="h-1.5 flex-1 rounded-full bg-indigo" />
        <li className="h-1.5 flex-1 rounded-full bg-indigo" />
      </ol>
      <p className="mt-3 text-[16px]">{tt('staffGuideBody')}</p>
    </section>
  );
}
