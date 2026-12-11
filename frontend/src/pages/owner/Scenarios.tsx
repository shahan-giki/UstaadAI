import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/endpoints';
import type { Scenario, ScenarioStatus } from '../../api/types';
import { OwnerJourney } from '../../components/Guide';
import { Button, EmptyState, ErrorNote, SampleDataBadge, SmartText, Spinner, useToast } from '../../components/ui';
import { useLogout } from '../../auth';
import { usePrefs, useT } from '../../prefs';

const FILTERS: { key: ScenarioStatus | 'all'; label: 'filterPending' | 'filterApproved' | 'filterRejected' | 'filterAll' }[] = [
  { key: 'pending_approval', label: 'filterPending' },
  { key: 'approved', label: 'filterApproved' },
  { key: 'rejected', label: 'filterRejected' },
  { key: 'all', label: 'filterAll' },
];

const TYPE_UR: Record<string, string> = {
  'Customer complaint': 'گاہک کی شکایت',
  'Return / refund': 'واپسی / رقم',
  'Discount request': 'رعایت کی درخواست',
  'Cash handling': 'نقدی',
  'Difficult customer': 'مشکل گاہک',
  'English conversation': 'انگریزی گفتگو',
};

export default function Scenarios() {
  const qc = useQueryClient();
  const toast = useToast();
  const tt = useT();
  const { lang } = usePrefs();
  const [filter, setFilter] = useState<ScenarioStatus | 'all'>('pending_approval');
  const [type, setType] = useState('');
  const list = useQuery({ queryKey: ['scenarios'], queryFn: () => api.scenarios() });
  const types = useQuery({ queryKey: ['scenario-types'], queryFn: api.scenarioTypes, staleTime: Infinity });

  const generate = useMutation({
    mutationFn: () => api.generateScenarios(5, type || undefined),
    onSuccess: ({ scenarios }) => {
      qc.invalidateQueries({ queryKey: ['scenarios'] });
      setFilter('pending_approval');
      toast(tt('generatedToast', { n: scenarios.length }));
    },
    onError: (e) => toast((e as Error).message, 'error'),
  });

  const all = list.data?.scenarios ?? [];
  const shown = filter === 'all' ? all : all.filter((s) => s.status === filter);
  const pending = all.filter((s) => s.status === 'pending_approval').length;
  const approved = all.filter((s) => s.status === 'approved').length;
  const logout = useLogout();

  return (
    <div className="space-y-5">
      <OwnerJourney place="scenarios" pending={pending} approved={approved} awaiting={0} onLogout={() => logout.mutate()} />
      <section>
        <h1 className="text-[24px] font-bold">{tt('scenariosTitle')}</h1>
        <p className="text-muted">{tt('scenariosIntro')}</p>
      </section>

      <section className="space-y-3 rounded-2xl border border-line bg-surface p-4">
        <label className="block">
          <span className="text-[15px] text-muted">{tt('scenarioKind')}</span>
          <select className="mt-1 min-h-12 w-full rounded-xl border border-line bg-surface px-3" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="">{tt('scenarioMix')}</option>
            {types.data?.types.map((item) => (
              <option key={item.type} value={item.type}>
                {tt('scenarioOnly', { label: lang === 'ur' ? TYPE_UR[item.label] ?? item.label : item.label })}
              </option>
            ))}
          </select>
        </label>
        <Button className="w-full" onClick={() => generate.mutate()} busy={generate.isPending}>
          {generate.isPending ? tt('generating') : tt('generateFive')}
        </Button>
      </section>

      <div role="tablist" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            role="tab"
            aria-selected={filter === f.key}
            onClick={() => setFilter(f.key)}
            className={`min-h-11 shrink-0 rounded-full border px-4 text-[15px] ${filter === f.key ? 'border-indigo bg-indigo text-white' : 'border-line bg-surface text-ink'}`}
          >
            {tt(f.label)}
            {f.key === 'pending_approval' && pending > 0 && <span className="ml-1.5 rounded-full bg-haldi px-1.5 text-[13px] font-bold text-ink">{pending}</span>}
          </button>
        ))}
      </div>

      {list.isLoading && <Spinner />}
      <ErrorNote error={list.error} />
      {!list.isLoading && shown.length === 0 && (
        <EmptyState title={filter === 'pending_approval' ? tt('emptyPending') : tt('emptyHere')}>
          {filter === 'pending_approval' ? tt('emptyPendingHint') : null}
        </EmptyState>
      )}
      <div className="space-y-4">
        {shown.map((s) => (
          <ScenarioCard key={s.id} s={s} />
        ))}
      </div>
    </div>
  );
}

const statusChip: Record<ScenarioStatus, { key: 'chipPending' | 'chipApproved' | 'chipRejected'; cls: string }> = {
  pending_approval: { key: 'chipPending', cls: 'bg-haldi-soft text-[#7a5306] border-haldi/60' },
  approved: { key: 'chipApproved', cls: 'bg-mehndi-soft text-mehndi border-mehndi/30' },
  rejected: { key: 'chipRejected', cls: 'bg-lal-soft text-lal border-lal/30' },
};

function ScenarioCard({ s }: { s: Scenario }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const refresh = () => qc.invalidateQueries({ queryKey: ['scenarios'] });

  const tt = useT();
  const approve = useMutation({ mutationFn: () => api.approveScenario(s.id), onSuccess: () => (refresh(), toast(tt('approvedToast', { title: s.title }))) });
  const reject = useMutation({ mutationFn: () => api.rejectScenario(s.id), onSuccess: () => (refresh(), toast(tt('rejectedToast', { title: s.title }))) });
  const chip = statusChip[s.status];

  return (
    <article className={`overflow-hidden rounded-2xl border bg-surface ${s.status === 'pending_approval' ? 'border-haldi' : 'border-line'}`}>
      <div className="space-y-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full border px-2.5 py-0.5 text-[13px] font-semibold ${chip.cls}`}>{tt(chip.key)}</span>
          <span className="text-[13px] text-muted">{s.type.replace(/_/g, ' ')}</span>
          {s.is_sample && <SampleDataBadge />}
        </div>
        {editing ? (
          <EditForm s={s} onDone={() => (setEditing(false), refresh())} />
        ) : (
          <>
            <h3 className="text-[18px] font-semibold leading-snug">{s.title}</h3>
            <SmartText text={s.situation_ur} className="text-[17px]" />
            {s.situation_roman && s.situation_roman !== s.situation_ur && <p className="text-[16px] text-ink/80">{s.situation_roman}</p>}
            <p className="text-[15px] text-muted">{tt('aiPlays', { name: s.persona.name, mood: s.persona.mood, goal: s.persona.goal, difficulty: s.persona.difficulty })}</p>
            <div>
              <p className="text-[15px] font-semibold">{tt('goodEmployee')}</p>
              <ul className="mt-1 list-disc space-y-0.5 ps-5 text-[15px]">
                {s.expected_behaviour.map((b, i) => (
                  <li key={i}>{b}</li>
                ))}
              </ul>
            </div>
            {s.policy_quotes.length > 0 && (
              <div className="space-y-1">
                <p className="text-[15px] font-semibold">{tt('fromPolicy')}</p>
                {s.policy_quotes.map((q, i) => (
                  <blockquote key={i} className="border-s-4 border-indigo/40 bg-indigo-soft/60 px-3 py-1.5 text-[15px]">
                    {q}
                  </blockquote>
                ))}
              </div>
            )}
          </>
        )}
      </div>
      {!editing && (
        <div className="grid grid-cols-3 gap-2 border-t border-line bg-cotton/60 p-3">
          <Button variant="success" onClick={() => approve.mutate()} busy={approve.isPending} disabled={s.status === 'approved'}>
            {tt('approve')}
          </Button>
          <Button variant="secondary" onClick={() => setEditing(true)}>
            {tt('edit')}
          </Button>
          <Button variant="danger" onClick={() => reject.mutate()} busy={reject.isPending} disabled={s.status === 'rejected'}>
            {tt('reject')}
          </Button>
        </div>
      )}
    </article>
  );
}

function EditForm({ s, onDone }: { s: Scenario; onDone: () => void }) {
  const toast = useToast();
  const tt = useT();
  const [title, setTitle] = useState(s.title);
  const [situation, setSituation] = useState(s.situation_ur);
  const [roman, setRoman] = useState(s.situation_roman ?? '');
  const [mood, setMood] = useState(s.persona.mood);
  const [goal, setGoal] = useState(s.persona.goal);
  const [expected, setExpected] = useState(s.expected_behaviour.join('\n'));
  const save = useMutation({
    mutationFn: () =>
      api.editScenario(s.id, {
        title,
        situation_ur: situation,
        ...(roman.trim() ? { situation_roman: roman.trim() } : {}),
        persona: { ...s.persona, mood, goal },
        expected_behaviour: expected.split('\n').map((x) => x.trim()).filter(Boolean),
      }),
    onSuccess: () => (toast(tt('scenarioSaved')), onDone()),
  });
  const input = 'mt-1 min-h-12 w-full rounded-xl border border-line px-3';
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
    >
      <label className="block">
        <span className="text-[15px] text-muted">{tt('titleLabel')}</span>
        <input className={input} value={title} onChange={(e) => setTitle(e.target.value)} />
      </label>
      <label className="block">
        <span className="text-[15px] text-muted">{tt('situationUrdu')}</span>
        <textarea dir="auto" className={`${input} min-h-28 py-2`} value={situation} onChange={(e) => setSituation(e.target.value)} />
      </label>
      <label className="block">
        <span className="text-[15px] text-muted">{tt('situationRoman')}</span>
        <textarea className={`${input} min-h-24 py-2`} value={roman} onChange={(e) => setRoman(e.target.value)} />
      </label>
      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <span className="text-[15px] text-muted">{tt('customerMood')}</span>
          <input className={input} value={mood} onChange={(e) => setMood(e.target.value)} />
        </label>
        <label className="block">
          <span className="text-[15px] text-muted">{tt('customerWants')}</span>
          <input className={input} value={goal} onChange={(e) => setGoal(e.target.value)} />
        </label>
      </div>
      <label className="block">
        <span className="text-[15px] text-muted">{tt('expectedLines')}</span>
        <textarea className={`${input} min-h-28 py-2`} value={expected} onChange={(e) => setExpected(e.target.value)} />
      </label>
      <ErrorNote error={save.error} />
      <div className="grid grid-cols-2 gap-2">
        <Button type="submit" busy={save.isPending}>
          {tt('saveChanges')}
        </Button>
        <Button type="button" variant="secondary" onClick={onDone}>
          {tt('cancel')}
        </Button>
      </div>
    </form>
  );
}
