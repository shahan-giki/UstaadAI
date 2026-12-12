import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/endpoints';
import type { EmployeeSummary, Language } from '../../api/types';
import { Avatar } from '../../components/Avatar';
import { ConfirmReadiness, ReadinessBadge, topicLabel } from '../../components/Readiness';
import { Button, EmptyState, ErrorNote, Spinner, useToast } from '../../components/ui';
import { Bar } from './Dashboard';
import { jobLabel, shortLabel } from '../../i18n/present';
import { useT, useUiLang } from '../../prefs';

export default function Employees() {
  const { id } = useParams();
  return id ? <EmployeeDetail id={id} /> : <EmployeeList />;
}

function EmployeeList() {
  const list = useQuery({ queryKey: ['employees'], queryFn: api.employees });
  const business = useQuery({ queryKey: ['business'], queryFn: api.business });
  const [adding, setAdding] = useState(false);
  const tt = useT();
  const code = business.data?.business.code;
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-[24px] font-bold">{tt('staffTitle')}</h1>
        <Button variant="secondary" onClick={() => setAdding((a) => !a)} aria-expanded={adding}>
          {adding ? tt('close') : tt('addStaff')}
        </Button>
      </div>
      {code && (
        <p className="text-[15px] text-muted">
          {tt('shopCode')}: <span className="font-semibold tracking-wide text-ink">{code}</span>
        </p>
      )}
      {adding && <AddEmployee onDone={() => setAdding(false)} />}
      {list.isLoading && <Spinner />}
      <ErrorNote error={list.error} />
      {list.data?.employees.length === 0 && <EmptyState title={tt('noStaff')}>{tt('noStaffHint')}</EmptyState>}
      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {list.data?.employees.map((e) => (
          <EmployeeRow key={e.id} e={e} />
        ))}
      </ul>
    </div>
  );
}

function EmployeeRow({ e }: { e: EmployeeSummary }) {
  const tt = useT();
  const lang = useUiLang();
  const toast = useToast();
  const qc = useQueryClient();
  const [shown, setShown] = useState(false);
  const origin = window.location.origin;
  const takeInvite = () => api.staffInvite(e.id, origin);
  const copy = () => {
    const text = takeInvite().then((r) => {
      qc.invalidateQueries({ queryKey: ['employees'] });
      return r.invite.message;
    });
    const write =
      typeof ClipboardItem !== 'undefined' && navigator.clipboard.write
        ? navigator.clipboard.write([new ClipboardItem({ 'text/plain': text.then((value) => new Blob([value], { type: 'text/plain' })) })])
        : text.then((value) => navigator.clipboard.writeText(value));
    write.then(() => toast(tt('inviteCopied'))).catch((err: unknown) => toast((err as Error).message, 'error'));
  };
  const share = () => {
    const tab = window.open('about:blank', '_blank');
    takeInvite()
      .then((r) => {
        qc.invalidateQueries({ queryKey: ['employees'] });
        const url = r.invite.whatsappUrl;
        if (r.invite.sentBy !== 'owner' || !url.startsWith('https://wa.me/?text=')) {
          tab?.close();
          return;
        }
        if (tab) tab.location.href = url;
        else window.location.assign(url);
      })
      .catch((err: unknown) => {
        tab?.close();
        toast((err as Error).message, 'error');
      });
  };
  const replacePin = useMutation({
    mutationFn: () => api.newStaffPin(e.id, origin),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['employees'] });
      toast(tt('pinReplaced'));
    },
    onError: (err) => toast((err as Error).message, 'error'),
  });
  return (
    <li className="flex h-full flex-col space-y-3 rounded-2xl border border-line bg-surface shadow-[0_1px_2px_rgba(14,16,36,0.04)] p-6">
      <Link to={`/owner/employees/${e.id}`} className="block">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-3">
            <Avatar name={e.name} src={e.photo_url} />
            <div className="min-w-0">
              <p className="font-semibold">{shortLabel(e.name)}</p>
              <p className="text-[14px] text-muted">{jobLabel(e.job_title, tt('navStaff'), lang)}</p>
            </div>
          </div>
          <span className="text-right">
            <span className="block text-[24px] font-bold leading-none tabular-nums text-indigo">{e.avg_score ?? '—'}</span>
            <span className="text-[12px] text-muted">{tt('avgScore')}</span>
          </span>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <ReadinessBadge status={e.readiness_status} />
          <span className="text-[13px] text-muted">{tt('sessionsScored', { n: e.sessions_evaluated })}</span>
        </div>
      </Link>
      {e.readiness_status === 'suggested_ready' && <ConfirmReadiness employeeId={e.id} name={e.name} status={e.readiness_status} />}
      <div className="mt-auto space-y-2 border-t border-line pt-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[28px] font-bold leading-none tracking-[0.28em] tabular-nums">{shown && e.pin ? e.pin : '••••'}</p>
          <button type="button" onClick={() => setShown((v) => !v)} className="min-h-11 px-3 font-semibold text-indigo">
            {shown ? tt('hidePin') : tt('revealPin')}
          </button>
        </div>
        <p className="text-[14px] text-muted">{tt('inviteOwnerOnly')}</p>
        <div className="flex gap-2">
          <button type="button" onClick={copy} className="min-h-11 flex-1 rounded-lg border border-line font-semibold">
            {tt('copyInvite')}
          </button>
          <button type="button" onClick={share} className="min-h-11 flex-1 rounded-lg bg-indigo font-semibold text-white">
            {tt('shareWhatsApp')}
          </button>
        </div>
        <button type="button" onClick={() => replacePin.mutate()} disabled={replacePin.isPending} className="min-h-11 w-full font-semibold text-indigo disabled:opacity-50">
          {tt('newPin')}
        </button>
      </div>
    </li>
  );
}

function EmployeeDetail({ id }: { id: string }) {
  const p = useQuery({ queryKey: ['progress', id], queryFn: () => api.employeeProgress(id) });
  const tt = useT();
  const lang = useUiLang();
  const toast = useToast();
  const qc = useQueryClient();
  const [retryId, setRetryId] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const retry = useMutation({
    mutationFn: (scenarioId: string) => api.requestRetry(id, scenarioId, note),
    onSuccess: () => {
      setRetryId(null);
      setNote('');
      toast(tt('requestRetry'));
      qc.invalidateQueries({ queryKey: ['priorities'] });
    },
    onError: (e) => toast((e as Error).message, 'error'),
  });
  if (p.isLoading) return <Spinner />;
  if (p.error || !p.data) return <ErrorNote error={p.error ?? tt('notFound')} />;
  const { employee, sessions, weakestCriteria, topics } = p.data;
  return (
    <div className="space-y-5">
      <Link to="/owner/employees" className="inline-flex min-h-11 items-center font-semibold text-indigo">
        ← {tt('allStaffLink')}
      </Link>
      <section className="space-y-3 rounded-2xl border border-line bg-surface shadow-[0_1px_2px_rgba(14,16,36,0.04)] p-6">
        <div className="flex items-center gap-3">
          <Avatar name={employee.name} src={employee.photo_url} className="h-16 w-16" />
          <div>
            <h1 className="text-[22px] font-bold">{shortLabel(employee.name)}</h1>
            <p className="text-muted">{jobLabel(employee.job_title, tt('navStaff'), lang)}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <ReadinessBadge status={employee.readiness_status} />
        </div>
        <p className="text-[14px] text-muted">{tt('aiAdvice')}</p>
        <ConfirmReadiness employeeId={employee.id} name={employee.name} status={employee.readiness_status} />
      </section>

      {(weakestCriteria.length > 0 || topics.length > 0) && (
        <section className="space-y-3 rounded-2xl border border-line bg-surface p-4">
          <h2 className="text-[19px] font-semibold">{tt('weakestAreas')}</h2>
          <ul className="space-y-2.5">
            {topics.slice(0, 3).map((t) => (
              <Bar key={t.topic} label={topicLabel(t.topic, lang)} pct={t.avg_score} note={`${t.n}×`} />
            ))}
            {weakestCriteria.map((c) => (
              <Bar key={c.criterion} label={c.criterion} pct={c.pct} />
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-2">
        <h2 className="text-[19px] font-semibold">{tt('sessionsHeading')}</h2>
        {sessions.length === 0 && <EmptyState title={tt('noPracticeYet')} />}
        <ul className="space-y-2">
          {sessions.map((s) => (
            <li key={s.id} className="rounded-2xl border border-line bg-surface p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold leading-snug">{s.scenario_title}</p>
                  <p className="text-[13px] text-muted">
                    {s.mode === 'english_practice' ? tt('englishMode') : tt('urduRole')} · {s.input_mode} · {new Date(s.started_at).toLocaleString()}
                  </p>
                  {s.input_mode === 'video' && <span className="mt-1 inline-flex rounded-full border border-ink px-2 py-0.5 text-[12px] font-semibold">{tt('watchVideo')}</span>}
                </div>
                <span className="text-[20px] font-bold tabular-nums text-indigo">{s.overall_score ?? (s.status === 'active' ? '…' : '—')}</span>
              </div>
              {s.video_url && <video src={s.video_url} controls className="mt-3 w-full rounded-lg bg-black" />}
              <button type="button" onClick={() => setRetryId(s.id)} className="mt-3 min-h-11 font-semibold text-indigo">
                {tt('requestRetry')}
              </button>
              {retryId === s.id && (
                <form
                  className="mt-2 space-y-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    retry.mutate(s.scenario_id);
                  }}
                >
                  <label className="block text-[14px] text-muted">
                    {tt('coachingNote')}
                    <textarea value={note} onChange={(e) => setNote(e.target.value)} required minLength={4} rows={2} className="mt-1 w-full rounded-lg border border-line px-3 py-2" />
                  </label>
                  <Button type="submit" busy={retry.isPending}>
                    {tt('priorityPractice')}
                  </Button>
                </form>
              )}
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
  const tt = useT();
  const [f, setF] = useState({ name: '', email: '', jobTitle: '', preferredLanguage: 'en' as Language });
  const add = useMutation({
    mutationFn: () => api.addEmployee(f),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['employees'] });
      toast(tt('staffAdded', { name: f.name }));
      onDone();
    },
  });
  const input = 'mt-1 min-h-12 w-full rounded-xl border border-line px-3';
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <form
      className="space-y-3 rounded-2xl border border-line bg-surface p-4"
      onSubmit={(e) => {
        e.preventDefault();
        add.mutate();
      }}
    >
      <label className="block">
        <span className="text-[15px] text-muted">{tt('name')}</span>
        <input className={input} value={f.name} onChange={set('name')} required minLength={2} />
      </label>
      <label className="block">
        <span className="text-[15px] text-muted">{tt('emailLogin')}</span>
        <input className={input} type="email" value={f.email} onChange={set('email')} required />
      </label>
      <p className="text-[14px] text-muted">{tt('pinPrivate')}</p>
      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <span className="text-[15px] text-muted">{tt('job')}</span>
          <input className={input} value={f.jobTitle} onChange={set('jobTitle')} placeholder="Salesman" />
        </label>
        <label className="block">
          <span className="text-[15px] text-muted">{tt('language')}</span>
          <select className={`${input} bg-surface`} value={f.preferredLanguage} onChange={set('preferredLanguage')}>
            <option value="en">English</option>
            <option value="ur">اردو</option>
          </select>
        </label>
      </div>
      <ErrorNote error={add.error} />
      <Button type="submit" className="w-full" busy={add.isPending}>
        {tt('addStaffMember')}
      </Button>
    </form>
  );
}
