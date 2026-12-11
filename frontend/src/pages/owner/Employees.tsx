import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/endpoints';
import type { EmployeeSummary, Language } from '../../api/types';
import { ConfirmReadiness, ReadinessBadge, topicLabel } from '../../components/Readiness';
import { Button, EmptyState, ErrorNote, SampleDataBadge, Spinner, useToast } from '../../components/ui';
import { Bar } from './Dashboard';

export default function Employees() {
  const { id } = useParams();
  return id ? <EmployeeDetail id={id} /> : <EmployeeList />;
}

function EmployeeList() {
  const list = useQuery({ queryKey: ['employees'], queryFn: api.employees });
  const [adding, setAdding] = useState(false);
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-[24px] font-bold">Staff</h1>
        <Button variant="secondary" onClick={() => setAdding((a) => !a)} aria-expanded={adding}>
          {adding ? 'Close' : 'Add staff'}
        </Button>
      </div>
      {adding && <AddEmployee onDone={() => setAdding(false)} />}
      {list.isLoading && <Spinner />}
      <ErrorNote error={list.error} />
      {list.data?.employees.length === 0 && <EmptyState title="Abhi koi staff nahi">“Add staff” se pehla salesman add karein.</EmptyState>}
      <ul className="space-y-3">
        {list.data?.employees.map((e) => (
          <EmployeeRow key={e.id} e={e} />
        ))}
      </ul>
    </div>
  );
}

function EmployeeRow({ e }: { e: EmployeeSummary }) {
  return (
    <li className="space-y-3 rounded-2xl border border-line bg-white p-4">
      <Link to={`/owner/employees/${e.id}`} className="block">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-semibold">{e.name}</p>
            <p className="text-[14px] text-muted">{e.job_title ?? 'Staff'}</p>
          </div>
          <span className="text-right">
            <span className="block text-[24px] font-bold leading-none tabular-nums text-indigo">{e.avg_score ?? '—'}</span>
            <span className="text-[12px] text-muted">avg score</span>
          </span>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <ReadinessBadge status={e.readiness_status} />
          <span className="text-[13px] text-muted">{e.sessions_evaluated} sessions scored</span>
          {e.is_sample && <SampleDataBadge />}
        </div>
      </Link>
      {e.readiness_status === 'suggested_ready' && <ConfirmReadiness employeeId={e.id} name={e.name} status={e.readiness_status} />}
    </li>
  );
}

function EmployeeDetail({ id }: { id: string }) {
  const p = useQuery({ queryKey: ['progress', id], queryFn: () => api.employeeProgress(id) });
  if (p.isLoading) return <Spinner />;
  if (p.error || !p.data) return <ErrorNote error={p.error ?? 'Not found'} />;
  const { employee, sessions, weakestCriteria, topics } = p.data;
  return (
    <div className="space-y-5">
      <Link to="/owner/employees" className="inline-flex min-h-11 items-center font-semibold text-indigo">
        ← All staff
      </Link>
      <section className="space-y-3 rounded-2xl border border-line bg-white p-4">
        <div>
          <h1 className="text-[22px] font-bold">{employee.name}</h1>
          <p className="text-muted">{employee.job_title}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ReadinessBadge status={employee.readiness_status} />
          {employee.is_sample && <SampleDataBadge />}
        </div>
        <p className="text-[14px] text-muted">AI sirf mashwara deta hai. “Ready” ka faisla aap karte hain.</p>
        <ConfirmReadiness employeeId={employee.id} name={employee.name} status={employee.readiness_status} />
      </section>

      {(weakestCriteria.length > 0 || topics.length > 0) && (
        <section className="space-y-3 rounded-2xl border border-line bg-white p-4">
          <h2 className="text-[19px] font-semibold">Weakest areas</h2>
          <ul className="space-y-2.5">
            {topics.slice(0, 3).map((t) => (
              <Bar key={t.topic} label={topicLabel(t.topic)} pct={t.avg_score} note={`${t.n}×`} />
            ))}
            {weakestCriteria.map((c) => (
              <Bar key={c.criterion} label={c.criterion} pct={c.pct} />
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-2">
        <h2 className="text-[19px] font-semibold">Sessions</h2>
        {sessions.length === 0 && <EmptyState title="Abhi tak koi practice nahi" />}
        <ul className="space-y-2">
          {sessions.map((s) => (
            <li key={s.id} className="rounded-2xl border border-line bg-white p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold leading-snug">{s.scenario_title}</p>
                  <p className="text-[13px] text-muted">
                    {s.mode === 'english_practice' ? 'English' : 'Urdu role-play'} · {s.input_mode} · {new Date(s.started_at).toLocaleString()}
                  </p>
                </div>
                <span className="text-[20px] font-bold tabular-nums text-indigo">{s.overall_score ?? (s.status === 'active' ? '…' : '—')}</span>
              </div>
              {s.policy_violations?.map((v, i) => (
                <p key={i} className="mt-1 text-[14px] text-lal">
                  ✗ {v.what}
                </p>
              ))}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function AddEmployee({ onDone }: { onDone: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [f, setF] = useState({ name: '', email: '', password: '', jobTitle: '', preferredLanguage: 'roman_ur' as Language });
  const add = useMutation({
    mutationFn: () => api.addEmployee(f),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['employees'] });
      toast(`${f.name} added. Share the email and password with them.`);
      onDone();
    },
  });
  const input = 'mt-1 min-h-12 w-full rounded-xl border border-line px-3';
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <form
      className="space-y-3 rounded-2xl border border-line bg-white p-4"
      onSubmit={(e) => {
        e.preventDefault();
        add.mutate();
      }}
    >
      <label className="block">
        <span className="text-[15px] text-muted">Name</span>
        <input className={input} value={f.name} onChange={set('name')} required minLength={2} />
      </label>
      <label className="block">
        <span className="text-[15px] text-muted">Email (login)</span>
        <input className={input} type="email" value={f.email} onChange={set('email')} required />
      </label>
      <label className="block">
        <span className="text-[15px] text-muted">Temporary password</span>
        <input className={input} type="text" value={f.password} onChange={set('password')} required minLength={6} />
      </label>
      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <span className="text-[15px] text-muted">Job</span>
          <input className={input} value={f.jobTitle} onChange={set('jobTitle')} placeholder="Salesman" />
        </label>
        <label className="block">
          <span className="text-[15px] text-muted">Language</span>
          <select className={`${input} bg-white`} value={f.preferredLanguage} onChange={set('preferredLanguage')}>
            <option value="roman_ur">Roman Urdu</option>
            <option value="ur">اردو</option>
            <option value="en">English</option>
          </select>
        </label>
      </div>
      <ErrorNote error={add.error} />
      <Button type="submit" className="w-full" busy={add.isPending}>
        Add staff member
      </Button>
    </form>
  );
}
