import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/endpoints';
import type { Scenario } from '../../api/types';
import { useMe } from '../../auth';
import { situationFor, t } from '../../i18n/strings';
import { StaffJourney, StepLabel } from '../../components/Guide';
import { LanguageSwitcher } from '../../components/LanguageSwitcher';
import { PracticeModePicker, type InputMode } from '../../components/PracticeMode';
import { EmptyState, ErrorNote, SampleDataBadge, SmartText, Spinner, useToast } from '../../components/ui';

const moodTone = (mood: string) => (/angry|upset|rude|naraz|impatient|annoyed/i.test(mood) ? 'text-lal' : 'text-muted');

export default function EmployeeHome() {
  const me = useMe().data!;
  const lang = me.preferred_language;
  const nav = useNavigate();
  const toast = useToast();
  const qc = useQueryClient();
  const [inputMode, setInputMode] = useState<InputMode>('text');
  const setLang = useMutation({
    mutationFn: (l: 'ur' | 'roman_ur') => api.setLanguage(l),
    onSuccess: (r) => qc.setQueryData(['me'], r.user),
    onError: (e) => toast((e as Error).message, 'error'),
  });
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
        <p className="text-muted" dir={lang === 'ur' ? 'rtl' : 'ltr'}>
          {lang === 'ur' ? <span className="urdu">{t('greeting', lang)}</span> : t('greeting', lang)}
          <span dir="ltr">, {me.name.replace(/\s*\(.*\)/, '')}</span>
        </p>
        <h1 className={`text-[24px] font-bold leading-snug ${lang === 'ur' ? 'urdu' : ''}`} dir={lang === 'ur' ? 'rtl' : 'ltr'}>
          {t('pickScenario', lang)}
        </h1>
      </section>

      <StaffJourney lang={lang} />

      <section>
        <StepLabel n={1}>{lang === 'ur' ? 'زبان' : 'Zubaan'}</StepLabel>
        <LanguageSwitcher value={lang} onChange={(l) => setLang.mutate(l)} />
      </section>

      <section>
        <StepLabel n={2}>{lang === 'ur' ? 'جواب کا طریقہ' : 'Jawab kaise denge'}</StepLabel>
        <PracticeModePicker
          value={inputMode}
          onChange={setInputMode}
          labels={{ text: t('textMode', lang), voice: t('voiceMode', lang), video: t('videoMode', lang) }}
        />
      </section>

      <StepLabel n={3}>{lang === 'ur' ? 'صورتحال چنیں' : 'Scenario chunein'}</StepLabel>

      {list.isLoading && <Spinner />}
      <ErrorNote error={list.error} />
      {!list.isLoading && urdu.length === 0 && <EmptyState title={t('noScenarios', lang)} />}

      <ul className="space-y-3">
        {urdu.map((s, i) => (
          <li key={s.id}>
            <button
              onClick={() => start.mutate(s)}
              disabled={start.isPending}
              className={`w-full rounded-2xl border bg-white p-4 text-left transition-colors hover:border-indigo disabled:opacity-60 ${i === 0 ? 'border-haldi' : 'border-line'}`}
            >
              {i === 0 && (
                <p className={`mb-2 text-[14px] font-semibold text-[#7a5306] ${lang === 'ur' ? 'urdu' : ''}`} dir={lang === 'ur' ? 'rtl' : 'ltr'}>
                  {lang === 'ur' ? 'یہاں سے شروع کریں' : 'Yahan se shuru karein'}
                </p>
              )}
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-[18px] font-semibold leading-snug">{s.title}</h2>
                {start.isPending && start.variables?.id === s.id ? (
                  <span className="mt-1 h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-indigo/25 border-t-indigo" />
                ) : (
                  <span aria-hidden className={`mt-1 shrink-0 rounded-full bg-indigo-soft px-3 text-[14px] font-semibold text-indigo ${lang === 'ur' ? 'urdu-label' : 'py-1'}`}>
                    {t('start', lang)}
                  </span>
                )}
              </div>
              <SmartText text={situationFor(s, lang)} className="mt-1 text-[16px] text-ink/85" />
              <p className="mt-2 text-[14px]">
                <span className="font-semibold">{s.persona.name}</span> · <span className={moodTone(s.persona.mood)}>{s.persona.mood}</span> · {s.persona.difficulty}
              </p>
              {s.is_sample && <SampleDataBadge className="mt-2" />}
            </button>
          </li>
        ))}
      </ul>

      <Link to="/app/english" className="block rounded-2xl bg-indigo p-4 text-white">
        <p className="text-[18px] font-semibold">{t('englishCardTitle', lang)}</p>
        <p className={`mt-1 text-white/80 ${lang === 'ur' ? 'urdu' : ''}`} dir={lang === 'ur' ? 'rtl' : 'ltr'}>
          {t('englishCardBody', lang)}
        </p>
      </Link>
    </div>
  );
}
