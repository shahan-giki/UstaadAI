import { useState } from 'react';
import { createPortal } from 'react-dom';
import { useMutation } from '@tanstack/react-query';
import { api } from '../api/endpoints';
import { useMe } from '../auth';
import { isUrduScript, t } from '../i18n/strings';
import { SmartText, useToast } from './ui';

interface Turn {
  role: 'user' | 'assistant';
  text: string;
}

/** Shop-policy and how-to helper. It cannot approve a scenario or mark anyone ready. */
export function HelpButton({ light = false }: { light?: boolean }) {
  const me = useMe().data;
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const lang = me?.preferred_language === 'ur' ? 'ur' : 'roman_ur';
  const openLabel = t('helpOpen', lang);

  const ask = useMutation({
    mutationFn: (message: string) => api.help(message, turns),
    onSuccess: (r) => setTurns((t) => [...t, { role: 'assistant', text: r.reply.display_text }]),
    onError: (e) => toast((e as Error).message, 'error'),
  });

  const send = () => {
    const message = draft.trim();
    if (!message || ask.isPending) return;
    setDraft('');
    setTurns((t) => [...t, { role: 'user', text: message }]);
    ask.mutate(message);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`shrink-0 rounded-full px-3 text-[15px] font-semibold ${isUrduScript(openLabel) ? 'min-h-14' : 'min-h-11'} ${light ? 'bg-white/15 text-white hover:bg-white/25' : 'bg-indigo text-white'}`}
      >
        {isUrduScript(openLabel) ? <span className="urdu-label">{openLabel}</span> : openLabel}
      </button>
      {open && createPortal(
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40" role="presentation" onClick={() => setOpen(false)}>
          <section
            role="dialog"
            aria-label={t('helpTitle', lang)}
            className="flex max-h-[80dvh] w-full max-w-[480px] flex-col rounded-t-2xl bg-white shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
              <div>
                <h2 className={`text-[18px] font-semibold ${lang === 'ur' ? 'urdu' : ''}`}>{t('helpTitle', lang)}</h2>
                <p className="text-[13px] text-muted">{t('helpHint', lang)}</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} className="min-h-11 rounded-lg px-3 font-semibold text-indigo" aria-label="Close">
                {t('helpClose', lang)}
              </button>
            </header>
            <div className="flex-1 space-y-2 overflow-y-auto px-4 py-3" aria-live="polite">
              {turns.length === 0 && <p className="text-[15px] text-muted">{t('helpEmpty', lang)}</p>}
              {turns.map((turn, i) => (
                <div key={i} className={`flex ${turn.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] rounded-2xl px-3 py-2 text-[16px] ${turn.role === 'user' ? 'bg-bubble-me' : 'bg-cotton'}`}>
                    <SmartText text={turn.text} />
                  </div>
                </div>
              ))}
              {ask.isPending && <p className="text-[14px] text-muted">{t('helpThinking', lang)}</p>}
            </div>
            <form
              className="flex items-end gap-2 border-t border-line px-3 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
              onSubmit={(e) => {
                e.preventDefault();
                send();
              }}
            >
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                rows={2}
                maxLength={500}
                dir="auto"
                aria-label={t('helpPlaceholder', lang)}
                placeholder={t('helpPlaceholder', lang)}
                className="max-h-28 min-h-12 flex-1 resize-none rounded-2xl border border-line bg-cotton px-3 py-2 text-[16px]"
              />
              <button type="submit" disabled={ask.isPending || !draft.trim()} className="min-h-12 rounded-xl bg-indigo px-4 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-55">
                {t('send', lang)}
              </button>
            </form>
          </section>
        </div>,
        document.body,
      )}
    </>
  );
}
