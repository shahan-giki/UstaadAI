import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/endpoints';
import type { ChatMessage, Language, SessionStart, TurnResult } from '../../api/types';
import { useAppConfig, useMe } from '../../auth';
import { isUrduScript, situationFor, t } from '../../i18n/strings';
import { HelpButton } from '../../components/HelpChat';
import { MicButton } from '../../components/MicButton';
import { VideoStage } from '../../components/VideoStage';
import { Button, SampleDataBadge, SmartText, Spinner, useToast } from '../../components/ui';
import { speakReply, stopSpeaking } from '../../voice';

export default function Training() {
  const { id = '' } = useParams();
  const location = useLocation();
  const nav = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const me = useMe().data!;
  const config = useAppConfig().data;
  const initial = location.state as SessionStart | undefined;

  const state = useQuery({ queryKey: ['session', id], queryFn: () => api.sessionState(id), enabled: !initial });
  const session = initial?.session ?? state.data?.session;
  const scenario = initial?.scenario ?? state.data?.scenario;

  const [messages, setMessages] = useState<ChatMessage[]>(initial?.messages ?? []);
  const [draft, setDraft] = useState('');
  const [done, setDone] = useState(false);
  const [voiceOn, setVoiceOn] = useState(initial?.session.input_mode === 'voice' || initial?.session.input_mode === 'video');
  const [lang, setLang] = useState<Language>(initial?.session.language ?? 'roman_ur');
  const [showSituation, setShowSituation] = useState(true);
  const endRef = useRef<HTMLDivElement>(null);

  const isEnglish = session?.mode === 'english_practice';
  const uiLang: Language = isEnglish ? 'roman_ur' : me.preferred_language;
  const voiceLang = isEnglish ? 'en' : 'ur';

  useEffect(() => {
    if (state.data) {
      setMessages(state.data.messages);
      setLang(state.data.session.language);
      setDone(state.data.session.status !== 'active');
      setVoiceOn(state.data.session.input_mode === 'voice' || state.data.session.input_mode === 'video');
    }
  }, [state.data]);

  // Auto-play the AI's opening line in voice mode.
  useEffect(() => {
    if ((initial?.session.input_mode === 'voice' || initial?.session.input_mode === 'video') && initial.messages[0]) {
      speakReply({ audioUrl: initial.audioUrl, displayText: initial.messages[0].display_text, speakText: initial.messages[0].speak_text, lang: voiceLang });
    }
    return stopSpeaking;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length]);

  const onTurn = (r: TurnResult, spoken: boolean) => {
    setMessages((m) => [...m.filter((x) => !x.id.startsWith('tmp-')), r.employeeMessage, r.aiMessage]);
    setDone(r.done);
    if (spoken || voiceOn || session?.input_mode === 'video') speakReply({ audioUrl: r.audioUrl, displayText: r.aiReply.display_text, speakText: r.aiReply.speak_text, lang: voiceLang });
  };
  const optimistic = (text: string) =>
    setMessages((m) => [...m, { id: `tmp-${Date.now()}`, role: 'employee', display_text: text, created_at: new Date().toISOString() }]);
  const rollback = (e: unknown) => {
    setMessages((m) => m.filter((x) => !x.id.startsWith('tmp-')));
    toast((e as Error).message, 'error');
  };

  const sendText = useMutation({
    mutationFn: (v: { text: string; voice: boolean }) => api.sendTurn(id, v.text, v.voice),
    onMutate: (v) => optimistic(v.text),
    onSuccess: (r, v) => onTurn(r, v.voice),
    onError: rollback,
  });
  const sendAudio = useMutation({
    mutationFn: (blob: Blob) => api.sendAudio(id, blob),
    onMutate: () => optimistic('🎙 …'),
    onSuccess: (r) => onTurn(r, true),
    onError: rollback,
  });
  const finish = useMutation({
    mutationFn: () => api.finish(id),
    onSuccess: (r) => {
      stopSpeaking();
      qc.setQueryData(['result', id], r);
      qc.invalidateQueries({ queryKey: ['me'] });
      nav(`/app/result/${id}`, { replace: true });
    },
    onError: (e) => toast((e as Error).message, 'error'),
  });
  const switchLang = useMutation({
    mutationFn: (l: 'ur' | 'roman_ur') => api.setSessionLanguage(id, l),
    onMutate: (l) => setLang(l),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['me'] }),
  });

  const busy = sendText.isPending || sendAudio.isPending;
  const employeeTurns = messages.filter((m) => m.role === 'employee' && !m.id.startsWith('tmp-')).length;

  if (!session || !scenario) {
    return <div className="mx-auto max-w-[480px] px-4">{state.isError ? <p className="py-6 text-lal">{(state.error as Error).message}</p> : <Spinner />}</div>;
  }

  const submit = () => {
    const text = draft.trim();
    if (!text || busy || done) return;
    setDraft('');
    sendText.mutate({ text, voice: false });
  };

  return (
    <div className="mx-auto flex h-dvh max-w-[480px] flex-col bg-[#ECEEE8]">
      {/* Header: who you're talking to */}
      <header className="bg-indigo text-white">
        <div className="ajrak-band" />
        <div className="flex flex-wrap items-center gap-2 px-2 py-2">
          <Link to="/app" onClick={stopSpeaking} aria-label="Back" className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/10">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M15 5l-7 7 7 7" /></svg>
          </Link>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-haldi text-[18px] font-bold text-indigo-deep">{scenario.persona.name[0]}</div>
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold leading-tight">{scenario.persona.name}</p>
            <p className="truncate text-[13px] text-white/75">
              AI {isEnglish ? 'customer · English' : 'customer'} · {scenario.persona.mood}
            </p>
          </div>
          {!isEnglish && (
            <div role="radiogroup" aria-label="Chat language" className="flex shrink-0 rounded-full bg-white/10 p-0.5 text-[13px]">
              {(['ur', 'roman_ur'] as const).map((l) => (
                <button key={l} type="button" role="radio" aria-checked={lang === l} onClick={() => switchLang.mutate(l)} className={`min-h-11 rounded-full px-2.5 ${lang === l ? 'bg-white font-semibold text-indigo' : 'text-white/85'} ${l === 'ur' ? 'urdu' : ''}`}>
                  {l === 'ur' ? 'اردو' : 'Roman'}
                </button>
              ))}
            </div>
          )}
          <HelpButton light />
        </div>
      </header>

      {/* Situation card */}
      <div className="border-b border-line bg-white px-4 py-2">
        <button className="flex min-h-11 w-full items-center justify-between text-[15px] font-semibold text-indigo" onClick={() => setShowSituation((s) => !s)} aria-expanded={showSituation}>
          <span>
            {t('yourSituation', uiLang)}: {scenario.title}
          </span>
          <span aria-hidden>{showSituation ? '−' : '+'}</span>
        </button>
        {showSituation && (
          <div className="pb-2">
            <SmartText text={situationFor(scenario, isEnglish ? 'en' : lang)} className="text-[16px]" />
            {scenario.is_sample && <SampleDataBadge className="mt-1" />}
          </div>
        )}
      </div>

      {session.input_mode === 'video' && (
        <VideoStage
          personaName={scenario.persona.name}
          caption={[...messages].reverse().find((m) => m.role === 'ai')?.display_text ?? situationFor(scenario, isEnglish ? 'en' : lang)}
          speechLang={voiceLang}
          disabled={busy || done}
          recordLabel={t('record', uiLang)}
          stopLabel={t('stopRecording', uiLang)}
          cameraLabel={t('yourCamera', uiLang)}
          customerLabel={t('customerVideo', uiLang)}
          onSpoken={(text) => (setVoiceOn(true), sendText.mutate({ text, voice: true }))}
          onListen={() => {
            const last = [...messages].reverse().find((m) => m.role === 'ai');
            if (last) speakReply({ displayText: last.display_text, speakText: last.speak_text, lang: voiceLang });
          }}
          onError={(msg) => toast(msg, 'error')}
        />
      )}

      {/* Messages */}
      <div className="flex-1 space-y-2 overflow-y-auto px-3 py-4" aria-live="polite">
        {messages.map((m) => (
          <Bubble key={m.id} m={m} lang={voiceLang} />
        ))}
        {busy && (
          <div className="flex w-16 items-center justify-center gap-1 rounded-2xl rounded-tl-sm bg-white px-3 py-3" aria-label="Customer is typing">
            {[0, 1, 2].map((i) => (
              <span key={i} className="typing-dot h-2 w-2 rounded-full bg-muted" />
            ))}
          </div>
        )}
        {done && <p className="mx-auto w-fit rounded-full bg-white/80 px-3 py-1 text-center text-[14px] text-muted">{t('conversationOver', uiLang)}</p>}
        <div ref={endRef} />
      </div>

      {/* Composer */}
      <footer className="space-y-2 border-t border-line bg-white px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2">
        {(done || employeeTurns >= 1) && (
          <Button variant={done ? 'primary' : 'secondary'} className="w-full" onClick={() => finish.mutate()} busy={finish.isPending} disabled={busy || employeeTurns === 0}>
            {finish.isPending ? t('checking', uiLang) : t('endAndFeedback', uiLang)}
          </Button>
        )}
        {!done && (
          <div className="flex items-end gap-2">
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), submit())}
              dir="auto"
              rows={1}
              maxLength={1000}
              placeholder={isEnglish ? 'Type your reply in English…' : t('typeReply', uiLang)}
              aria-label="Your reply"
              className={`max-h-32 min-h-12 flex-1 resize-none rounded-3xl border border-line bg-cotton px-4 py-3 text-[16px] ${isUrduScript(draft) ? 'urdu py-1' : ''}`}
            />
            {draft.trim() ? (
              <button onClick={submit} disabled={busy} aria-label={t('send', uiLang)} className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-indigo text-white disabled:opacity-50">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M3 20l18-8L3 4v6l12 2-12 2z" /></svg>
              </button>
            ) : (
              config && (
                <MicButton
                  provider={config.voiceProvider}
                  lang={voiceLang}
                  disabled={busy}
                  label={t('holdToTalk', uiLang)}
                  listeningLabel={t('listening', uiLang)}
                  onText={(text) => (setVoiceOn(true), sendText.mutate({ text, voice: true }))}
                  onAudio={(blob) => (setVoiceOn(true), sendAudio.mutate(blob))}
                  onError={(msg) => toast(msg, 'error')}
                />
              )
            )}
          </div>
        )}
        {!done && !draft && <p className="text-center text-[12px] text-muted">{t('holdToTalk', uiLang)}</p>}
      </footer>
    </div>
  );
}

function Bubble({ m, lang }: { m: ChatMessage; lang: 'ur' | 'en' }) {
  const mine = m.role === 'employee';
  const pending = m.id.startsWith('tmp-');
  return (
    <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[85%] rounded-2xl px-3.5 py-2 shadow-[0_1px_0_rgba(27,30,44,0.08)] ${mine ? 'rounded-tr-sm bg-bubble-me' : 'rounded-tl-sm bg-bubble-ai'} ${pending ? 'opacity-60' : ''}`}>
        <SmartText text={m.display_text} className="text-[17px]" />
        {m.transcript_raw && m.transcript_raw !== m.display_text && <p className="mt-1 text-[12px] text-muted">heard: {m.transcript_raw}</p>}
        {!mine && (
          <button
            onClick={() => speakReply({ displayText: m.display_text, speakText: m.speak_text, lang })}
            className="mt-0.5 min-h-11 text-[13px] font-semibold text-indigo"
            aria-label="Play this message"
          >
            ▶ {lang === 'en' ? 'Listen' : 'Suniye'}
          </button>
        )}
      </div>
    </div>
  );
}
