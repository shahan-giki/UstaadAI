import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { api } from '../../api/endpoints';
import { StepLabel } from '../../components/Guide';
import { PracticeModePicker, type InputMode } from '../../components/PracticeMode';
import { EmptyState, ErrorNote, SampleDataBadge, Spinner, useToast } from '../../components/ui';

export default function EnglishPractice() {
  const nav = useNavigate();
  const toast = useToast();
  const [inputMode, setInputMode] = useState<InputMode>('text');
  const list = useQuery({ queryKey: ['training-scenarios'], queryFn: api.trainingScenarios });
  const start = useMutation({
    mutationFn: (id: string) => api.startEnglish(id, inputMode),
    onSuccess: (r) => nav(`/app/session/${r.session.id}`, { state: r }),
    onError: (e) => toast((e as Error).message, 'error'),
  });
  const english = list.data?.scenarios.filter((s) => s.type === 'english_conversation') ?? [];

  return (
    <div className="space-y-5">
      <section>
        <h1 className="text-[24px] font-bold">English practice</h1>
        <p className="text-muted">Foreign ya overseas customer se English mein baat karein. Baad mein har ghalti Roman Urdu mein samjhai jayegi — grammar, behtar alfaaz aur aap ka level.</p>
      </section>

      <section className="rounded-2xl border border-haldi bg-haldi-soft p-4">
        <p className="text-[14px] font-semibold text-[#7a5306]">Qadam 2 / 2</p>
        <p className="mt-1 text-[16px]">Tareeqa neeche set hai. Kisi English scenario par tap karein. Ghalatiyan Roman Urdu mein samjhai jayengi.</p>
      </section>
      <section>
        <StepLabel n={1}>Tareeqa</StepLabel>
        <PracticeModePicker value={inputMode} onChange={setInputMode} labels={{ text: 'Type', voice: 'Speak', video: 'Video' }} />
      </section>
      <StepLabel n={2}>Scenario chunein</StepLabel>

      {list.isLoading && <Spinner />}
      <ErrorNote error={list.error} />
      {!list.isLoading && english.length === 0 && <EmptyState title="No English scenarios approved yet">Owner se kahein “English conversation” scenarios generate aur approve karein.</EmptyState>}

      <ul className="space-y-3">
        {english.map((s) => (
          <li key={s.id}>
            <button onClick={() => start.mutate(s.id)} disabled={start.isPending} className="w-full rounded-2xl border border-line bg-white p-4 text-left hover:border-indigo disabled:opacity-60">
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-[18px] font-semibold leading-snug">{s.title}</h2>
                {start.isPending && start.variables === s.id ? (
                  <span className="mt-1 h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-indigo/25 border-t-indigo" />
                ) : (
                  <span aria-hidden className="mt-1 shrink-0 rounded-full bg-indigo-soft px-3 py-1 text-[14px] font-semibold text-indigo">Start</span>
                )}
              </div>
              <p className="mt-1 text-[16px] text-ink/85">{s.situation_ur}</p>
              <p className="mt-2 text-[14px] text-muted">
                {s.persona.name} · {s.persona.mood} · {s.persona.difficulty}
              </p>
              {s.is_sample && <SampleDataBadge className="mt-2" />}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
