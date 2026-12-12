import { useEffect, useRef, useState } from 'react';
import { MAX_CLIP_MS, speechRecognitionCtor, startBrowserRecognition, stopSpeaking } from '../voice';
import { PersonaFace } from './Avatar';
import { SmartText } from './ui';
import { useT } from '../prefs';

type CameraBlock = 'denied' | 'missing' | 'insecure';

type Phase =
  | { kind: 'blocked'; reason: CameraBlock }
  | { kind: 'live' }
  | { kind: 'recording'; started: number }
  | { kind: 'review'; url: string; blob: Blob; transcript: string | null };

const CLIP_BITS = { videoBitsPerSecond: 700_000, audioBitsPerSecond: 64_000 };

function cameraBlock(err: unknown): CameraBlock {
  if (!window.isSecureContext) return 'insecure';
  if (err instanceof DOMException && (err.name === 'NotFoundError' || err.name === 'NotReadableError')) return 'missing';
  return 'denied';
}

interface Props {
  personaName: string;
  caption: string;
  speechLang: 'ur' | 'en';
  disabled?: boolean;
  recordLabel: string;
  stopLabel: string;
  cameraLabel: string;
  customerLabel: string;
  fallbackLabel: string;
  sendLabel: string;
  againLabel: string;
  onSubmit: (clip: { blob: Blob; text: string }) => void;
  onListen: () => void;
  onError: (msg: string) => void;
}

/** Split view: the customer on one side, the staff camera on the other. The clip is kept even if speech recognition hears nothing. */
export function VideoStage({ personaName, caption, speechLang, disabled, recordLabel, stopLabel, cameraLabel, customerLabel, fallbackLabel, sendLabel, againLabel, onSubmit, onListen, onError }: Props) {
  const cam = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const speech = useRef<ReturnType<typeof startBrowserRecognition> | null>(null);
  const heard = useRef<string | null>(null);
  const [cameraOn, setCameraOn] = useState(false);
  const [level, setLevel] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [typed, setTyped] = useState('');
  const [phase, setPhase] = useState<Phase>({ kind: 'live' });
  const tt = useT();

  const openCamera = () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setPhase({ kind: 'blocked', reason: window.isSecureContext ? 'missing' : 'insecure' });
      return;
    }
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'user' }, audio: true })
      .then((s) => {
        stream.current?.getTracks().forEach((t) => t.stop());
        stream.current = s;
        setCameraOn(true);
        setPhase({ kind: 'live' });
        if (cam.current) cam.current.srcObject = s;
      })
      .catch((err: unknown) => setPhase({ kind: 'blocked', reason: cameraBlock(err) }));
  };

  useEffect(() => {
    let cancelled = false;
    let audio: AudioContext | null = null;
    let frame = 0;
    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: 'user' }, audio: true })
      .then((s) => {
        if (cancelled) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        stream.current = s;
        setCameraOn(true);
        if (cam.current) cam.current.srcObject = s;
        const Ctx = window.AudioContext;
        audio = new Ctx();
        const analyser = audio.createAnalyser();
        analyser.fftSize = 256;
        audio.createMediaStreamSource(s).connect(analyser);
        const data = new Uint8Array(analyser.fftSize);
        const tick = () => {
          analyser.getByteTimeDomainData(data);
          let sum = 0;
          for (const v of data) {
            const n = (v - 128) / 128;
            sum += n * n;
          }
          setLevel(Math.min(1, Math.sqrt(sum / data.length) * 4));
          frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      })
      .catch((err: unknown) => {
        if (!cancelled) setPhase({ kind: 'blocked', reason: cameraBlock(err) });
      });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      void audio?.close();
      if (recorder.current && recorder.current.state === 'recording') recorder.current.stop();
      speech.current?.stop();
      stream.current?.getTracks().forEach((t) => t.stop());
      stopSpeaking();
    };
    // Camera is requested once for this screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (cam.current && stream.current && phase.kind !== 'review') cam.current.srcObject = stream.current;
  }, [cameraOn, phase.kind]);

  useEffect(() => {
    if (phase.kind !== 'recording') return;
    const id = window.setInterval(() => setElapsed(Math.round((Date.now() - phase.started) / 1000)), 250);
    return () => window.clearInterval(id);
  }, [phase]);

  const stop = () => {
    if (recorder.current && recorder.current.state !== 'inactive') recorder.current.stop();
    const pending = speech.current?.result;
    speech.current?.stop();
    speech.current = null;
    pending
      ?.then((text) => {
        heard.current = text.trim() || null;
        setPhase((p) => (p.kind === 'review' ? { ...p, transcript: heard.current } : p));
      })
      .catch(() => undefined);
  };

  const start = () => {
    const live = stream.current;
    if (!live || disabled || phase.kind === 'recording') return;
    stopSpeaking();
    setTyped('');
    heard.current = null;
    if (speechRecognitionCtor()) {
      try {
        speech.current = startBrowserRecognition(speechLang);
      } catch (e) {
        onError((e as Error).message);
      }
    }
    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus') ? 'video/webm;codecs=vp8,opus' : MediaRecorder.isTypeSupported('video/webm') ? 'video/webm' : MediaRecorder.isTypeSupported('video/mp4') ? 'video/mp4' : '';
    const rec = new MediaRecorder(live, mime ? { mimeType: mime, ...CLIP_BITS } : CLIP_BITS);
    const parts: Blob[] = [];
    rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
    rec.onstop = () => {
      const blob = new Blob(parts, { type: rec.mimeType || 'video/webm' });
      const url = URL.createObjectURL(blob);
      setPhase((prev) => {
        if (prev.kind === 'review') URL.revokeObjectURL(prev.url);
        return { kind: 'review', url, blob, transcript: heard.current };
      });
    };
    recorder.current = rec;
    rec.start();
    setPhase({ kind: 'recording', started: Date.now() });
    setElapsed(0);
    window.setTimeout(() => {
      if (recorder.current === rec && rec.state === 'recording') stop();
    }, MAX_CLIP_MS);
  };

  const again = () => {
    setPhase((prev) => {
      if (prev.kind === 'review') URL.revokeObjectURL(prev.url);
      return { kind: 'live' };
    });
    setTyped('');
  };

  const send = () => {
    if (phase.kind !== 'review' || disabled) return;
    const text = (phase.transcript || typed).trim();
    if (!text) return;
    onSubmit({ blob: phase.blob, text });
  };

  const clock = `${String(Math.floor(elapsed / 60)).padStart(2, '0')}:${String(elapsed % 60).padStart(2, '0')}`;
  const bars = [0.35, 0.7, 1, 0.55, 0.8];

  return (
    <div className="space-y-3 border-b border-line bg-cotton px-3 py-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <section aria-label={customerLabel} className="relative flex min-h-52 flex-col justify-end overflow-hidden rounded-lg bg-[#0b0b1a] text-[#eef0ff]">
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
            <PersonaFace name={personaName} className="h-20 w-20" />
            <div className="flex h-8 items-end gap-1" aria-hidden>
              {bars.map((h, i) => (
                <span key={i} className="w-1.5 rounded-full bg-[#eef0ff]/80" style={{ height: `${Math.round((phase.kind === 'recording' ? 0.25 : h) * 32)}px`, animation: phase.kind === 'live' ? `pulse 1.${i}s ease-in-out infinite` : undefined }} />
              ))}
            </div>
          </div>
          <button type="button" onClick={onListen} className="absolute right-2 top-2 min-h-11 rounded-full bg-black/40 px-3 text-[13px] font-semibold">
            Suniye
          </button>
          <div className="relative bg-black/60 px-3 py-2">
            <SmartText text={caption} className="text-[15px] text-white" />
          </div>
        </section>

        <section aria-label={cameraLabel} className="relative min-h-52 overflow-hidden rounded-lg bg-ink">
          {phase.kind === 'review' ? (
            <video src={phase.url} controls className="h-full min-h-52 w-full object-cover" />
          ) : (
            <video ref={cam} autoPlay muted playsInline className="h-full min-h-52 w-full object-cover" />
          )}
          {!cameraOn && phase.kind !== 'review' && <p className="absolute inset-0 flex items-center justify-center px-3 text-center text-[14px] text-white">Camera</p>}
          {phase.kind === 'recording' && <p className="absolute left-2 top-2 rounded-full bg-lal px-2 py-0.5 text-[12px] font-semibold text-white">REC {clock}</p>}
          {phase.kind !== 'review' && (
            <div className="absolute inset-x-3 bottom-3 h-1.5 overflow-hidden rounded-full bg-white/30" aria-hidden>
              <div className="h-full bg-white" style={{ width: `${Math.round(level * 100)}%` }} />
            </div>
          )}
        </section>
      </div>

      {phase.kind === 'blocked' ? (
        <div className="space-y-2 rounded-2xl border border-line bg-surface shadow-[0_1px_2px_rgba(14,16,36,0.04)] p-4">
          <p>{phase.reason === 'missing' ? tt('cameraMissing') : phase.reason === 'insecure' ? tt('cameraInsecure') : tt('cameraDenied')}</p>
          <button type="button" onClick={openCamera} className="min-h-12 w-full rounded-lg bg-indigo font-semibold text-white">
            {tt('tryCamera')}
          </button>
        </div>
      ) : phase.kind === 'review' ? (
        <div className="space-y-2">
          {phase.transcript ? (
            <p className="text-[15px]">{phase.transcript}</p>
          ) : (
            <>
              <p className="text-[14px] text-muted">{fallbackLabel}</p>
              <textarea value={typed} onChange={(e) => setTyped(e.target.value)} rows={2} className="min-h-12 w-full rounded-2xl border border-line bg-surface shadow-[0_1px_2px_rgba(14,16,36,0.04)] px-3 py-2 text-[16px]" />
            </>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={again} className="min-h-12 rounded-2xl border border-line bg-surface shadow-[0_1px_2px_rgba(14,16,36,0.04)] font-semibold">
              {againLabel}
            </button>
            <button type="button" onClick={send} disabled={disabled || !(phase.transcript || typed.trim())} className="min-h-12 rounded-lg bg-indigo font-semibold text-white disabled:opacity-55">
              {sendLabel}
            </button>
          </div>
        </div>
      ) : (
        <button type="button" onClick={phase.kind === 'recording' ? stop : start} disabled={disabled || !cameraOn} aria-pressed={phase.kind === 'recording'} className={`min-h-12 w-full rounded-lg font-semibold text-white disabled:cursor-not-allowed disabled:opacity-55 ${phase.kind === 'recording' ? 'bg-lal' : 'bg-indigo'}`}>
          {phase.kind === 'recording' ? stopLabel : recordLabel}
        </button>
      )}
    </div>
  );
}
