import { useState } from 'react';
import { Link } from 'react-router-dom';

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
  // Confirm Ready beats approval, approval beats practice, practice beats generating more.
  const current = awaiting > 0 ? 4 : pending > 0 ? 2 : approved > 0 ? 3 : 1;
  const onScenarios = place === 'scenarios';
  if (!open) {
    return (
      <button type="button" onClick={show} className="min-h-11 text-[15px] font-semibold text-indigo">
        Guide dikhayein
      </button>
    );
  }

  const steps = [
    {
      n: 1,
      title: 'Naye scenarios banayein',
      body: onScenarios ? 'Neeche Generate 5 scenarios dabayein.' : 'Sample practice pehle se maujood hai. Demo ke liye 5 naye scenarios generate karein.',
      action: onScenarios ? undefined : { label: 'Scenarios kholein', to: '/owner/scenarios' as const },
    },
    {
      n: 2,
      title: 'Approve karein',
      body: pending > 0 ? `${pending} scenarios staff ko abhi nazar nahi aa rahe. ${onScenarios ? 'Neeche har card par Approve dabayein.' : 'Har card par Approve dabayein.'}` : 'Jo scenario theek ho us par Approve. Galat ho to Reject.',
      action: onScenarios ? undefined : { label: 'Approve karein', to: '/owner/scenarios' as const },
    },
    {
      n: 3,
      title: 'Bilal se practice',
      body: 'Log out karein, Bilal se login karein, ek scenario kholein, jawab dein, phir feedback lein.',
      action: { label: 'Log out, phir Bilal', onClick: onLogout },
    },
    {
      n: 4,
      title: 'Confirm Ready',
      body: awaiting > 0 ? 'AI ne ready kaha hai. Neeche Confirm Ready dabayein. Sirf owner yeh kar sakta hai.' : 'Jab AI ready kahe, yahin Confirm Ready dabayein.',
    },
  ];

  return (
    <section aria-labelledby="owner-journey" className="rounded-2xl border border-haldi bg-haldi-soft p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[14px] font-semibold text-[#7a5306]">Qadam {current} / 4</p>
          <h2 id="owner-journey" className="text-[18px] font-semibold">
            Login ke baad yeh karein
          </h2>
        </div>
        <Hide onClick={dismiss} label="Chhupayein" />
      </div>
      <ol className="mt-3 flex gap-1" aria-hidden>
        {steps.map((s) => (
          <li key={s.n} className={`h-1.5 flex-1 rounded-full ${s.n <= current ? 'bg-indigo' : 'bg-white'}`} />
        ))}
      </ol>
      <ol className="mt-3 space-y-2">
        {steps.map((s) => {
          const on = s.n === current;
          return (
            <li key={s.n} className={`rounded-xl p-3 ${on ? 'bg-white' : ''}`} aria-current={on ? 'step' : undefined}>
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

export function StaffJourney({ lang }: { lang: 'ur' | 'roman_ur' | 'en' }) {
  const { open, dismiss, show } = useOpen('staff');
  const ur = lang === 'ur';
  if (!open) {
    return (
      <button type="button" onClick={show} className={`min-h-11 text-[15px] font-semibold text-indigo ${ur ? 'urdu-label' : ''}`}>
        {ur ? 'رہنمائی دکھائیں' : 'Guide dikhayein'}
      </button>
    );
  }
  return (
    <section aria-labelledby="staff-journey" className="rounded-2xl border border-haldi bg-haldi-soft p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className={`font-semibold text-[#7a5306] ${ur ? 'urdu text-[16px]' : 'text-[14px]'}`}>{ur ? 'قدم ۳ / ۳' : 'Qadam 3 / 3'}</p>
          <h2 id="staff-journey" className={`text-[18px] font-semibold ${ur ? 'urdu' : ''}`}>
            {ur ? 'مشق کیسے شروع کریں' : 'Practice kaise shuru karein'}
          </h2>
        </div>
        <Hide onClick={dismiss} label={ur ? 'چھپائیں' : 'Chhupayein'} />
      </div>
      <ol className="mt-3 flex gap-1" aria-hidden>
        <li className="h-1.5 flex-1 rounded-full bg-indigo" />
        <li className="h-1.5 flex-1 rounded-full bg-indigo" />
        <li className="h-1.5 flex-1 rounded-full bg-indigo" />
      </ol>
      <p className={`mt-3 text-[16px] ${ur ? 'urdu' : ''}`} dir={ur ? 'rtl' : 'ltr'}>
        {ur
          ? 'زبان اور طریقہ نیچے سیٹ ہیں۔ اب پیلی سرحد والے کارڈ پر ٹیپ کریں۔ جواب کے بعد فیڈبیک لیں۔'
          : 'Zubaan aur tareeqa neeche set hain. Ab peele border wale card par tap karein. Jawab ke baad feedback lein.'}
      </p>
    </section>
  );
}
