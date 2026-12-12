import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { api } from '../../api/endpoints';
import { Banner } from '../../components/Banner';
import { PracticeModePicker, type InputMode } from '../../components/PracticeMode';
import { useLogout } from '../../auth';
import { Button, EmptyState, ErrorNote, Spinner, useToast } from '../../components/ui';
import { useT } from '../../prefs';

export default function EnglishPractice() {
  const nav = useNavigate();
  const toast = useToast();
  const tt = useT();
  const logout = useLogout();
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
      <Banner kicker={tt('bannerToday')} title={tt('englishTitle')} line={tt('englishIntro')} />

      <section>
        <p className="mb-2 text-[14px] font-semibold text-muted">{tt('method')}</p>
        <PracticeModePicker value={inputMode} onChange={setInputMode} labels={{ text: tt('textMode'), voice: tt('voiceMode'), video: tt('videoMode') }} />
      </section>

      {list.isLoading && <Spinner />}
      <ErrorNote error={list.error} />
      {!list.isLoading && english.length === 0 && (
        <EmptyState title={tt('noEnglish')}>
          <p>{tt('noEnglishHint')}</p>
          <Button type="button" variant="secondary" className="mt-4" onClick={() => logout.mutate()}>
            {tt('logoutSwitch')}
          </Button>
        </EmptyState>
      )}

      <ul className="space-y-3">
        {english.map((s) => (
          <li key={s.id}>
            <article className="rounded-2xl border border-line bg-surface shadow-[0_1px_2px_rgba(14,16,36,0.04)] p-4">
              <h2 className="text-[18px] font-semibold leading-snug">{s.title}</h2>
              <p className="mt-1 text-[16px] text-ink/85">{s.situation_ur}</p>
              <p className="mt-2 text-[14px] text-muted">
                {s.persona.name} · {s.persona.mood} · {s.persona.difficulty}
              </p>
              <Button className="mt-4 w-full" onClick={() => start.mutate(s.id)} busy={start.isPending && start.variables === s.id} disabled={start.isPending}>
                {tt('start')}
              </Button>
            </article>
          </li>
        ))}
      </ul>
    </div>
  );
}
