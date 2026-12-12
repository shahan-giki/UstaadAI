import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/endpoints';
import { Banner } from '../../components/Banner';
import { ConfirmReadiness, ReadinessBadge, topicLabel } from '../../components/Readiness';
import { Button, ErrorNote, Spinner } from '../../components/ui';
import { shortLabel } from '../../i18n/present';
import { useT, useUiLang } from '../../prefs';

export default function Dashboard() {
  const overview = useQuery({ queryKey: ['overview'], queryFn: api.overview });
  const employees = useQuery({ queryKey: ['employees'], queryFn: api.employees });

  const tt = useT();
  const lang = useUiLang();
  if (overview.isLoading || employees.isLoading) return <Spinner label={tt('loading')} />;
  const o = overview.data;
  const awaiting = employees.data?.employees.filter((e) => e.readiness_status === 'suggested_ready') ?? [];

  return (
    <div className="space-y-6">
      <ErrorNote error={overview.error || employees.error} />
      <Banner
        kicker={tt('bannerToday')}
        title={
          o && o.scenarios_pending > 0
            ? tt('bannerWaiting', { n: o.scenarios_pending })
            : awaiting.length > 0
              ? tt('stepReady')
              : tt('bannerClear')
        }
        line={o && o.scenarios_pending === 0 && awaiting.length === 0 ? (o.scenarios_approved > 0 ? tt('noDecisionPractice') : tt('noDecisionGenerate')) : ''}
      />
      {o && o.scenarios_pending > 0 && (
        <Link to="/owner/scenarios" className="block">
          <Button className="w-full">{tt('review')}</Button>
        </Link>
      )}

      {awaiting.length > 0 && <section className="space-y-3">
        {awaiting.map((e) => (
          <div key={e.id} className="space-y-3 rounded-2xl border border-line bg-surface shadow-[0_1px_2px_rgba(14,16,36,0.04)] p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <Link to={`/owner/employees/${e.id}`} className="font-semibold text-indigo underline-offset-2 hover:underline">
                  {shortLabel(e.name)}
                </Link>
                <p className="text-[14px] text-muted">{tt('scoreLine', { last: e.last_score ?? '—', avg: e.avg_score ?? '—', n: e.sessions_evaluated })}</p>
              </div>
              <ReadinessBadge status={e.readiness_status} />
            </div>
            <ConfirmReadiness employeeId={e.id} name={e.name} status={e.readiness_status} />
          </div>
        ))}
      </section>}

      {o && (
        <section className="space-y-3">
          <h2 className="text-[19px] font-semibold">{tt('trainingProgress')}</h2>
          <dl className="grid grid-cols-3 divide-x divide-line border-y border-line py-3 text-center">
            <Stat label={tt('staffTrained')} value={`${o.employees_trained}/${o.employees}`} />
            <Stat label={tt('averageScore')} value={o.avg_score ?? '—'} />
            <Stat label={tt('sessionsWord')} value={o.sessions_evaluated} />
          </dl>
          <div>
            <div className="flex justify-between text-[14px] text-muted">
              <span>{tt('completion')}</span>
              <span>{o.completion_pct}%</span>
            </div>
            <div className="mt-1 h-1.5 rounded-full bg-line" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={o.completion_pct} aria-label={tt('completion')}>
              <div className="h-full rounded-full bg-gradient-to-r from-indigo to-cyan transition-[width] duration-700" style={{ width: `${o.completion_pct}%` }} />
            </div>
          </div>
        </section>
      )}

      {o && (o.weakest_topics.length > 0 || o.weakest_criteria.length > 0) && (
        <section className="space-y-3 rounded-2xl border border-line bg-surface p-4">
          <h2 className="text-[19px] font-semibold">{tt('weakness')}</h2>
          <p className="text-[14px] text-muted">{tt('weaknessHint')}</p>
          <ul className="space-y-2.5">
            {o.weakest_topics.map((topic) => (
              <Bar key={topic.topic} label={topicLabel(topic.topic, lang)} pct={topic.avg_score} note={tt('sessionsNote', { n: topic.n })} />
            ))}
            {o.weakest_criteria.map((c) => (
              <Bar key={c.criterion} label={c.criterion} pct={c.pct} note={tt('allStaffNote')} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="px-1 py-1">
      <dd className="text-[28px] font-semibold tabular-nums text-ink">{value}</dd>
      <dt className="text-[13px] text-muted">{label}</dt>
    </div>
  );
}

export function Bar({ label, pct, note }: { label: string; pct: number; note?: string }) {
  const color = pct >= 75 ? 'var(--color-mehndi)' : pct >= 50 ? 'var(--color-ink)' : 'var(--color-lal)';
  return (
    <li>
      <div className="flex justify-between text-[15px]">
        <span>{label}</span>
        <span className="tabular-nums text-muted">
          {pct}%{note ? ` · ${note}` : ''}
        </span>
      </div>
      <div className="mt-1 h-2 rounded-full bg-cotton" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={label}>
        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color }} />
      </div>
    </li>
  );
}
