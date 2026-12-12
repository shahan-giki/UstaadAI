import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { api } from '../../api/endpoints';
import type { PolicyLookup } from '../../api/types';
import { useAppConfig } from '../../auth';
import { MicButton } from '../../components/MicButton';
import { Banner } from '../../components/Banner';
import { Button, SmartText, useToast } from '../../components/ui';
import { useT, useUiLang } from '../../prefs';

export default function Rulebook() {
  const tt = useT();
  const lang = useUiLang();
  const toast = useToast();
  const voice = useAppConfig().data?.voiceProvider ?? 'browser';
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState<PolicyLookup | null>(null);
  const ask = useMutation({
    mutationFn: (message: string) => api.lookupPolicy(message),
    onSuccess: setAnswer,
    onError: (e) => toast((e as Error).message, 'error'),
  });
  const send = (text: string) => {
    const message = text.trim();
    if (!message) return;
    setQuestion(message);
    ask.mutate(message);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Banner kicker={tt('navRulebook')} title={tt('rulebookTitle')} line={tt('rulebookHint')} />
      <form
        className="space-y-3 rounded-2xl border border-line bg-surface shadow-[0_1px_2px_rgba(14,16,36,0.04)] p-6"
        onSubmit={(e) => {
          e.preventDefault();
          send(question);
        }}
      >
        <textarea value={question} onChange={(e) => setQuestion(e.target.value)} rows={3} className="min-h-24 w-full rounded-lg border border-line bg-cotton px-3 py-2 text-[16px]" />
        <div className="flex items-center gap-2">
          <Button type="submit" busy={ask.isPending}>
            {tt('rulebookAsk')}
          </Button>
          <MicButton
            provider={voice}
            lang={lang === 'en' ? 'en' : 'ur'}
            label={tt('holdToTalk')}
            listeningLabel={tt('listening')}
            onText={send}
            onAudio={() => toast(tt('typeReply'))}
            onError={(msg) => toast(msg, 'error')}
          />
        </div>
      </form>
      {answer && (
        <section className="space-y-3 rounded-2xl border border-line bg-surface shadow-[0_1px_2px_rgba(14,16,36,0.04)] p-6">
          <SmartText text={answer.display_text} className="text-[17px]" />
          {answer.found &&
            answer.citations.map((quote) => (
              <blockquote key={quote} className="border-s-2 border-indigo ps-3 text-[15px] text-muted">
                <span className="block text-[12px] font-semibold">{tt('citedFrom')}</span>
                <SmartText text={quote} />
              </blockquote>
            ))}
        </section>
      )}
    </div>
  );
}
