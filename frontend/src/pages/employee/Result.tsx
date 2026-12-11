import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { api } from '../../api/endpoints';
import type { Evaluation } from '../../api/types';
import { t } from '../../i18n/strings';
import { usePrefs, useT } from '../../prefs';
import { Button, ErrorNote, SampleDataBadge, SmartText, Spinner, useToast } from '../../components/ui';

const band = (score: number, word = { good: 'Shabash!', mid: 'Theek hai — thora aur', low: 'Dobara practice karein' }) =>
  score >= 75 ? { color: 'var(--color-mehndi)', word: word.good } : score >= 50 ? { color: 'var(--color-haldi)', word: word.mid } : { color: 'var(--color-lal)', word: word.low };

export default function Result() {
  const { id = '' } = useParams();
  const nav = useNavigate();
  const toast = useToast();
  const { lang } = usePrefs();
  const tt = useT();
  const q = useQuery({ queryKey: ['result', id], queryFn: () => api.result(id) });
  const retry = useMutation({
    mutationFn: () => {
      const r = q.data!;
      return r.session.mode === 'english_practice' ? api.startEnglish(r.scenario.id, r.session.input_mode) : api.startSession(r.scenario.id, r.session.input_mode);
    },
    onSuccess: (r) => nav(`/app/session/${r.session.id}`, { state: r }),
    onError: (e) => toast((e as Error).message, 'error'),
  });

  if (q.isLoading) return <Spinner label={tt('loading')} />;
  if (q.error || !q.data) return <ErrorNote error={q.error ?? tt('notFound')} />;
  const { scenario, evaluation: ev, session } = q.data;
  if (!ev) return <p className="text-muted">{tt('feedbackWait')}</p>;

  return (
    <div className="space-y-5">
      <ScoreHeader ev={ev} title={scenario.title} />
      {scenario.is_sample && <SampleDataBadge />}

      {ev.policy_violations.length > 0 && (
        <Section title={t('violations', lang)} tone="lal">
          {ev.policy_violations.map((v, i) => (
            <div key={i} className="space-y-1.5">
              <p className="font-semibold text-lal">✗ {v.what}</p>
              {v.policy_quote && (
                <blockquote className="border-s-4 border-lal/50 bg-lal-soft px-3 py-2 text-[15px]">
                  <span className="text-[13px] text-muted">Aap ki dukaan ki policy:</span>
                  <br />“{v.policy_quote}”
                </blockquote>
              )}
            </div>
          ))}
        </Section>
      )}

      <Section title="Score breakdown">
        <ul className="space-y-3">
          {ev.rubric.map((r) => (
            <li key={r.criterion}>
              <div className="flex justify-between text-[15px]">
                <span className="font-semibold">{r.criterion}</span>
                <span className="tabular-nums text-muted">
                  {r.score}/{r.max}
                </span>
              </div>
              <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-cotton" role="meter" aria-valuemin={0} aria-valuemax={r.max} aria-valuenow={r.score} aria-label={r.criterion}>
                <div className="h-full rounded-full" style={{ width: `${(r.score / r.max) * 100}%`, background: band((r.score / r.max) * 100).color }} />
              </div>
              {r.comment && <p className="mt-0.5 text-[14px] text-muted">{r.comment}</p>}
            </li>
          ))}
        </ul>
      </Section>

      {ev.strengths.length > 0 && (
        <Section title={t('strengths', lang)}>
          <List items={ev.strengths} mark="✓" markClass="text-mehndi" />
        </Section>
      )}
      <Section title={t('improvements', lang)}>
        <List items={ev.improvements} mark="→" markClass="text-indigo" />
      </Section>

      {ev.english_feedback && <EnglishFeedbackBlock ev={ev} />}

      <Section title={t('betterReply', lang)}>
        <div className="rounded-2xl rounded-tr-sm bg-bubble-me px-4 py-3">
          <SmartText text={ev.better_reply_example} className="text-[17px]" />
        </div>
      </Section>

      <p className="rounded-xl bg-indigo-soft px-3 py-2 text-[14px] text-indigo">
        {ev.readiness_suggestion === 'suggested_ready'
          ? 'AI ne owner ko suggest kiya hai ke aap ready ho sakte hain. Final faisla owner karenge.'
          : 'Thori aur practice ke baad AI owner ko readiness suggest karega. Final faisla owner karte hain.'}
      </p>

      <div className="grid grid-cols-2 gap-2">
        <Button onClick={() => retry.mutate()} busy={retry.isPending}>
          {t('tryAgain', lang)}
        </Button>
        <Link to={session.mode === 'english_practice' ? '/app/english' : '/app'} className="inline-flex min-h-12 items-center justify-center rounded-xl border border-indigo/30 bg-surface font-semibold text-indigo">
          {t('home', lang)}
        </Link>
      </div>
    </div>
  );
}

/** The one celebratory moment: score inside an ajrak-bordered medallion. */
function ScoreHeader({ ev, title }: { ev: Evaluation; title: string }) {
  const tt = useT();
  const b = band(ev.overall_score, { good: tt('bandGood'), mid: tt('bandMid'), low: tt('bandLow') });
  const deg = (ev.overall_score / 100) * 360;
  return (
    <section className="overflow-hidden rounded-3xl bg-indigo text-white">
      <div className="ajrak-band" />
      <div className="flex items-center gap-5 p-5">
        <div className="relative h-28 w-28 shrink-0 rounded-full p-2" style={{ background: `conic-gradient(${b.color} ${deg}deg, rgb(255 255 255 / 0.15) 0)` }}>
          <div className="flex h-full w-full flex-col items-center justify-center rounded-full bg-indigo-deep">
            <span className="text-[40px] font-bold leading-none tabular-nums">{ev.overall_score}</span>
            <span className="text-[13px] text-white/70">/ 100</span>
          </div>
        </div>
        <div className="min-w-0">
          <p className="text-[22px] font-bold leading-tight">{b.word}</p>
          <p className="mt-1 text-white/80">{title}</p>
        </div>
      </div>
    </section>
  );
}

function EnglishFeedbackBlock({ ev }: { ev: Evaluation }) {
  const f = ev.english_feedback!;
  const tt = useT();
  return (
    <>
      <Section title={tt('englishLevel', { level: f.cefr_level })}>
        <p className="text-[15px]">{f.next_step}</p>
        {f.fluency_note && <p className="mt-2 text-[15px] text-muted">{f.fluency_note}</p>}
      </Section>
      {f.corrections.length > 0 && (
        <Section title={tt('grammarFixes')}>
          <ul className="space-y-3">
            {f.corrections.map((c, i) => (
              <li key={i} className="space-y-1 rounded-xl bg-cotton p-3 text-[15px]">
                <p className="text-lal line-through decoration-lal/50">{c.original}</p>
                <p className="font-semibold text-mehndi">{c.corrected}</p>
                <p className="text-muted">{c.why}</p>
              </li>
            ))}
          </ul>
        </Section>
      )}
      {f.vocabulary.length > 0 && (
        <Section title={tt('usefulWords')}>
          <ul className="space-y-2 text-[15px]">
            {f.vocabulary.map((v, i) => (
              <li key={i}>
                <b>{v.word}</b> — {v.meaning}
                <br />
                <span className="text-muted">“{v.example}”</span>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  );
}

function Section({ title, children, tone }: { title: string; children: React.ReactNode; tone?: 'lal' }) {
  return (
    <section className={`rounded-2xl border bg-surface p-4 ${tone === 'lal' ? 'border-lal/40' : 'border-line'}`}>
      <h2 className="mb-2 text-[18px] font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function List({ items, mark, markClass }: { items: string[]; mark: string; markClass: string }) {
  return (
    <ul className="space-y-1.5">
      {items.map((s, i) => (
        <li key={i} className="flex gap-2 text-[16px]">
          <span aria-hidden className={`font-bold ${markClass}`}>
            {mark}
          </span>
          <SmartText text={s} />
        </li>
      ))}
    </ul>
  );
}
