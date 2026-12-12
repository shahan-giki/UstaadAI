import { useState } from 'react';
import { createPortal } from 'react-dom';
import { useMutation } from '@tanstack/react-query';
import { api } from '../api/endpoints';
import { isUrduScript, t } from '../i18n/strings';
import { useUiLang } from '../prefs';
import { SmartText, useToast } from './ui';

interface Turn {
  role: 'user' | 'assistant';
  text: string;
}

/** Shop-policy and how-to helper. It cannot approve a scenario or mark anyone ready. */
export function HelpButton({ light = false, icon = false }: { light?: boolean; icon?: boolean }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [turns, setTurns] = useState<Turn[]>([]);
  const lang = useUiLang();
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
        aria-label={openLabel}
        onClick={() => setOpen(true)}
        className={
          icon
            ? `flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors ${light ? 'text-white hover:bg-white/10' : 'text-ink hover:bg-ink/5'}`
            : `shrink-0 rounded-full px-3 text-[15px] font-semibold ${isUrduScript(openLabel) ? 'min-h-14' : 'min-h-11'} ${light ? 'bg-white/15 text-white hover:bg-white/25' : 'bg-indigo text-white'}`
        }
      >
        {icon ? (
          <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <circle cx="12" cy="12" r="9" />
            <path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.8.4-1 .9-1 1.7V14" />
            <path d="M12 17h.01" />
          </svg>
        ) : isUrduScript(openLabel) ? (
          <span className="urdu-chip">{openLabel}</span>
        ) : (
          openLabel
        )}
      </button>
      {open && createPortal(
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-space/50 backdrop-blur-sm" role="presentation" onClick={() => setOpen(false)}>
          <section
            role="dialog"
            aria-label={t('helpTitle', lang)}
            className="flex max-h-[80dvh] w-full max-w-[480px] flex-col rounded-t-2xl bg-surface shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
              <div>
                <h2 className="text-[18px] font-semibold">{t('helpTitle', lang)}</h2>
                <p className="text-[13px] text-muted">{t('helpHint', lang)}</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} className="min-h-11 rounded-lg px-3 font-semibold text-indigo" aria-label={t('helpClose', lang)}>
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
