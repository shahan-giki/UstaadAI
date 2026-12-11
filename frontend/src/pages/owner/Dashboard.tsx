import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/endpoints';
import { useLogout } from '../../auth';
import { OwnerJourney } from '../../components/Guide';
import { ConfirmReadiness, ReadinessBadge, topicLabel } from '../../components/Readiness';
import { ErrorNote, Spinner } from '../../components/ui';

export default function Dashboard() {
  const overview = useQuery({ queryKey: ['overview'], queryFn: api.overview });
  const employees = useQuery({ queryKey: ['employees'], queryFn: api.employees });

  const logout = useLogout();
  if (overview.isLoading || employees.isLoading) return <Spinner label="Loading…" />;
  const o = overview.data;
  const awaiting = employees.data?.employees.filter((e) => e.readiness_status === 'suggested_ready') ?? [];

  return (
    <div className="space-y-6">
      <ErrorNote error={overview.error || employees.error} />
      <OwnerJourney pending={o?.scenarios_pending ?? 0} approved={o?.scenarios_approved ?? 0} awaiting={awaiting.length} onLogout={() => logout.mutate()} />
      <h1 className="text-[24px] font-bold">Aaj ka hisaab</h1>

      {/* Decisions only the owner can make come first */}
      <section className="space-y-3">
        <h2 className="text-[19px] font-semibold">Aap ke faislay</h2>
        {o && o.scenarios_pending > 0 ? (
          <Link to="/owner/scenarios" className="flex items-center justify-between rounded-2xl border border-haldi bg-haldi-soft p-4">
            <span>
              <b>{o.scenarios_pending} scenarios</b> need your approval before staff can practise them
            </span>
            <span className="font-semibold text-indigo">Review</span>
          </Link>
        ) : null}
        {awaiting.map((e) => (
          <div key={e.id} className="space-y-3 rounded-2xl border border-haldi bg-white p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <Link to={`/owner/employees/${e.id}`} className="font-semibold text-indigo underline-offset-2 hover:underline">
                  {e.name}
                </Link>
                <p className="text-[14px] text-muted">
                  Last score {e.last_score ?? '—'} · average {e.avg_score ?? '—'} · {e.sessions_evaluated} sessions
                </p>
              </div>
              <ReadinessBadge status={e.readiness_status} />
            </div>
            <ConfirmReadiness employeeId={e.id} name={e.name} status={e.readiness_status} />
          </div>
        ))}
        {o && o.scenarios_pending === 0 && awaiting.length === 0 && (
          <p className="rounded-2xl bg-white p-4 text-muted">
            {o.scenarios_approved > 0 ? 'Approve ka faisla baqi nahi. Upar qadam 3: Bilal se practice karwayein.' : 'Pehle scenarios generate karein, phir approve.'}
          </p>
        )}
      </section>

      {o && (
        <section className="space-y-3 rounded-2xl border border-line bg-white p-4">
          <h2 className="text-[19px] font-semibold">Training progress</h2>
          <dl className="grid grid-cols-3 gap-3 text-center">
            <Stat label="Staff trained" value={`${o.employees_trained}/${o.employees}`} />
            <Stat label="Average score" value={o.avg_score ?? '—'} />
            <Stat label="Sessions" value={o.sessions_evaluated} />
          </dl>
          <div>
            <div className="flex justify-between text-[14px] text-muted">
              <span>Completion</span>
              <span>{o.completion_pct}%</span>
            </div>
            <div className="mt-1 h-2.5 rounded-full bg-cotton" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={o.completion_pct} aria-label="Completion">
              <div className="h-full rounded-full bg-indigo" style={{ width: `${o.completion_pct}%` }} />
            </div>
          </div>
        </section>
      )}

      {o && (o.weakest_topics.length > 0 || o.weakest_criteria.length > 0) && (
        <section className="space-y-3 rounded-2xl border border-line bg-white p-4">
          <h2 className="text-[19px] font-semibold">Kahan kamzori hai</h2>
          <p className="text-[14px] text-muted">Lowest average first — train these next.</p>
          <ul className="space-y-2.5">
            {o.weakest_topics.map((t) => (
              <Bar key={t.topic} label={topicLabel(t.topic)} pct={t.avg_score} note={`${t.n} sessions`} />
            ))}
            {o.weakest_criteria.map((c) => (
              <Bar key={c.criterion} label={c.criterion} pct={c.pct} note="all staff" />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-cotton py-3">
      <dd className="text-[24px] font-bold tabular-nums text-indigo">{value}</dd>
      <dt className="text-[13px] text-muted">{label}</dt>
    </div>
  );
}

export function Bar({ label, pct, note }: { label: string; pct: number; note?: string }) {
  const color = pct >= 75 ? 'var(--color-mehndi)' : pct >= 50 ? 'var(--color-haldi)' : 'var(--color-lal)';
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
