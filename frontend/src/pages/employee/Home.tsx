import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { api } from '../../api/endpoints';
import type { Scenario } from '../../api/types';
import { useMe } from '../../auth';
import { personaLine, scenarioHeading } from '../../i18n/present';
import { Banner } from '../../components/Banner';
import { PracticeModePicker, type InputMode } from '../../components/PracticeMode';
import { StaffWaiting } from '../../components/StaffWaiting';
import { Button, ErrorNote, Spinner, useToast } from '../../components/ui';
import { staffFloor } from '../../portal';
import { useT, useUiLang } from '../../prefs';

function practiceLabel(s: Scenario, tt: (key: 'videoDone' | 'bestScore' | 'notStarted', vars?: Record<string, string | number>) => string) {
  if (s.video_completed) return tt('videoDone');
  if (s.best_score != null) return tt('bestScore', { n: s.best_score });
  return tt('notStarted');
}

export default function EmployeeHome() {
  const me = useMe().data!;
  const lang = useUiLang();
  const tt = useT();
  const nav = useNavigate();
  const toast = useToast();
  const [inputMode, setInputMode] = useState<InputMode>('text');
  const list = useQuery({ queryKey: ['training-scenarios'], queryFn: api.trainingScenarios });
  const priorities = useQuery({ queryKey: ['priorities'], queryFn: api.priorities });
  const start = useMutation({
    mutationFn: (id: string) => api.startSession(id, inputMode),
    onSuccess: (r) => nav(`/app/session/${r.session.id}`, { state: r }),
    onError: (e) => toast((e as Error).message, 'error'),
  });
  const business = useQuery({ queryKey: ['business'], queryFn: api.business });
  const urdu = list.data?.scenarios.filter((s) => s.type !== 'english_conversation') ?? [];
  const manager = business.data?.business.owner_name || business.data?.business.name || '';

  if (!list.isLoading && urdu.length === 0 && staffFloor(urdu.length).kind === 'waiting') {
    return (
      <div className="space-y-5">
        <ErrorNote error={list.error} />
        <StaffWaiting manager={manager} busy={list.isFetching} onRefresh={() => list.refetch()} />
        <Link to="/app/english" className="flex min-h-14 items-center justify-between gap-3 rounded-xl border-b border-line px-2 py-3 transition-colors hover:bg-indigo-soft">
          <span>
            <span className="block font-medium">{tt('englishCardTitle')}</span>
            <span className="block text-[14px] text-muted">{tt('englishCardBody')}</span>
          </span>
          <span className="shrink-0 text-[14px] font-semibold text-indigo transition-transform duration-300 group-hover:translate-x-1">{tt('openLesson')} →</span>
        </Link>
      </div>
    );
  }

  const [today, ...rest] = urdu;

  return (
    <div className="space-y-5">
      <Banner
        kicker={tt('bannerToday')}
        title={`${tt('greeting')}, ${me.name.replace(/\s*\([^)]*\)/g, '').trim()}`}
        line={tt('bannerCount', { n: urdu.length })}
      />

      {(priorities.data?.priorities.length ?? 0) > 0 && (
        <section className="space-y-3">
          <h2 className="text-[18px] font-semibold">{tt('priorityPractice')}</h2>
          {priorities.data?.priorities.map((p) => (
            <article key={p.scenario_id} className="rounded-lg border border-indigo bg-indigo-soft p-6">
              <p className="font-semibold">{p.title}</p>
              <p className="mt-1 text-[15px]">{p.note}</p>
              <p className="mt-1 text-[13px] text-muted">{tt('bestScore', { n: p.best_score })}</p>
              <Button className="mt-3" onClick={() => start.mutate(p.scenario_id)} busy={start.isPending && start.variables === p.scenario_id}>
                {tt('start')}
              </Button>
            </article>
          ))}
        </section>
      )}

      {list.isLoading && <Spinner />}
      <ErrorNote error={list.error} />

      {today && (
        <article className="rounded-2xl border border-line bg-surface shadow-[0_1px_2px_rgba(14,16,36,0.04)] p-4">
          <p className="text-[13px] font-semibold text-muted">{tt('startHere')}</p>
          <h2 className="tight-urdu mt-1 text-[20px] font-semibold leading-snug">{scenarioHeading(today, lang)}</h2>
          <p className="mt-1 text-[14px] text-muted">{personaLine(today.persona, lang)}</p>
          <p className="mt-2 inline-flex rounded-full border border-line px-2.5 py-0.5 text-[13px] font-semibold">{practiceLabel(today, tt)}</p>
          <Button className="mt-4 w-full" onClick={() => start.mutate(today.id)} busy={start.isPending && start.variables === today.id} disabled={start.isPending}>
            {tt('start')}
          </Button>
          <p className="mb-2 mt-4 text-[14px] font-semibold text-muted">{tt('stepMethod')}</p>
          <PracticeModePicker
            value={inputMode}
            onChange={setInputMode}
            labels={{ text: tt('textMode'), voice: tt('voiceMode'), video: tt('videoMode') }}
          />
        </article>
      )}

      {rest.length > 0 && (
        <section>
          <h2 className="mb-1 text-[14px] font-semibold text-muted">{tt('theRest')}</h2>
          <ul className="stagger divide-y divide-line border-y border-line">
            {rest.map((s) => (
              <li key={s.id}>
                <button
                  onClick={() => start.mutate(s.id)}
                  disabled={start.isPending}
                  className="group flex min-h-14 w-full items-center justify-between gap-3 rounded-xl px-2 py-3 text-start transition-colors hover:bg-indigo-soft disabled:opacity-60"
                >
                  <span>
                    <span className="block font-medium leading-snug">{scenarioHeading(s, lang)}</span>
                    <span className="block text-[14px] text-muted">{personaLine(s.persona, lang)}</span>
                    <span className="mt-1 inline-flex rounded-full border border-line px-2 py-0.5 text-[12px] font-semibold">{practiceLabel(s, tt)}</span>
                  </span>
                  <span className="shrink-0 text-[14px] font-semibold text-indigo transition-transform duration-300 group-hover:translate-x-1">{tt('openLesson')} →</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Link to="/app/english" className="flex min-h-14 items-center justify-between gap-3 rounded-xl border-b border-line px-2 py-3 transition-colors hover:bg-indigo-soft">
        <span>
          <span className="block font-medium">{tt('englishCardTitle')}</span>
          <span className="block text-[14px] text-muted">{tt('englishCardBody')}</span>
        </span>
        <span className="shrink-0 text-[14px] font-semibold text-indigo transition-transform duration-300 group-hover:translate-x-1">{tt('openLesson')} →</span>
      </Link>
    </div>
  );
}
