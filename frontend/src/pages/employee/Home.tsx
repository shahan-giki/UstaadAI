import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { api } from '../../api/endpoints';
import type { Scenario } from '../../api/types';
import { useMe } from '../../auth';
import { personaLine, scenarioDetail, scenarioHeading } from '../../i18n/present';
import { StaffJourney, StepLabel } from '../../components/Guide';
import { PracticeModePicker, type InputMode } from '../../components/PracticeMode';
import { EmptyState, ErrorNote, SampleDataBadge, Spinner, useToast } from '../../components/ui';
import { useT, useUiLang } from '../../prefs';

export default function EmployeeHome() {
  const me = useMe().data!;
  const lang = useUiLang();
  const tt = useT();
  const nav = useNavigate();
  const toast = useToast();
  const [inputMode, setInputMode] = useState<InputMode>('text');
  const list = useQuery({ queryKey: ['training-scenarios'], queryFn: api.trainingScenarios });
  const start = useMutation({
    mutationFn: (s: Scenario) => api.startSession(s.id, inputMode),
    onSuccess: (r) => nav(`/app/session/${r.session.id}`, { state: r }),
    onError: (e) => toast((e as Error).message, 'error'),
  });
  const urdu = list.data?.scenarios.filter((s) => s.type !== 'english_conversation') ?? [];

  return (
    <div className="space-y-5">
      <section>
        <p className="text-muted">
          {tt('greeting')}, {me.name.replace(/\s*\([^)]*\)/g, '').trim()}
        </p>
        <h1 className="text-[24px] font-bold leading-snug">{tt('pickScenario')}</h1>
      </section>

      <section>
        <StepLabel n={1}>{tt('stepMethod')}</StepLabel>
        <PracticeModePicker
          value={inputMode}
          onChange={setInputMode}
          labels={{ text: tt('textMode'), voice: tt('voiceMode'), video: tt('videoMode') }}
        />
      </section>

      <StepLabel n={2}>{tt('stepScenario')}</StepLabel>

      {list.isLoading && <Spinner />}
      <ErrorNote error={list.error} />
      {!list.isLoading && urdu.length === 0 && <EmptyState title={tt('noScenarios')} />}

      <ul className="space-y-3">
        {urdu.map((s, i) => (
          <li key={s.id}>
            <button
              onClick={() => start.mutate(s)}
              disabled={start.isPending}
              className={`w-full rounded-2xl border bg-surface p-4 text-start transition-colors hover:border-indigo disabled:opacity-60 ${i === 0 ? 'border-haldi' : 'border-line'}`}
            >
              {i === 0 && (
                <p className="mb-2 text-[14px] font-semibold text-[#7a5306]">{tt('startHere')}</p>
              )}
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-[18px] font-semibold leading-snug">{scenarioHeading(s, lang)}</h2>
                {start.isPending && start.variables?.id === s.id ? (
                  <span className="mt-1 h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-indigo/25 border-t-indigo" />
                ) : (
                  <span aria-hidden className="mt-1 shrink-0 rounded-full bg-indigo-soft px-3 py-1 text-[14px] font-semibold text-indigo">
                    {tt('start')}
                  </span>
                )}
              </div>
              {scenarioDetail(s, lang) && <p className="mt-1 text-[16px] text-ink/85">{scenarioDetail(s, lang)}</p>}
              <p className="mt-2 text-[14px] text-muted">{personaLine(s.persona, lang)}</p>
              {s.is_sample && <SampleDataBadge className="mt-2" />}
            </button>
          </li>
        ))}
      </ul>

      <StaffJourney />

      <Link to="/app/english" className="block rounded-2xl bg-indigo p-4 text-white">
        <p className="text-[18px] font-semibold">{tt('englishCardTitle')}</p>
        <p className="mt-1 text-white/80">
          {tt('englishCardBody')}
        </p>
      </Link>
    </div>
  );
}
