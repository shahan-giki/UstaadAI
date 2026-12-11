import { useEffect, useRef, useState } from 'react';
import { canRecordAudio, MAX_CLIP_MS, speechRecognitionCtor, startBrowserRecognition, startRecorder, stopSpeaking } from '../voice';

interface Props {
  provider: 'aws' | 'browser';
  lang: 'ur' | 'en';
  disabled?: boolean;
  label: string;
  listeningLabel: string;
  onText: (text: string) => void;
  onAudio: (blob: Blob) => void;
  onError: (msg: string) => void;
}

/** Hold-to-talk: press and hold, speak, release to send. Keyboard: hold Space/Enter. Auto-stops at 30 s. */
export function MicButton({ provider, lang, disabled, label, listeningLabel, onText, onAudio, onError }: Props) {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const stopRef = useRef<(() => void) | null>(null);
  const timers = useRef<number[]>([]);
  const supported = provider === 'aws' ? canRecordAudio() : !!speechRecognitionCtor();

  useEffect(() => () => stopRef.current?.(), []);

  if (!supported) {
    return <p className="px-1 text-[13px] text-muted">{provider === 'aws' ? 'This browser cannot record audio.' : 'Voice needs Google Chrome.'}</p>;
  }

  const begin = async () => {
    if (disabled || recording) return;
    stopSpeaking();
    try {
      if (provider === 'aws') {
        const r = await startRecorder();
        stopRef.current = r.stop;
        r.result.then((blob) => (blob.size > 1500 ? onAudio(blob) : onError('Too short — hold the button while you speak.')));
      } else {
        const r = startBrowserRecognition(lang);
        stopRef.current = r.stop;
        r.result.then((t) => (t ? onText(t) : onError('No speech heard. Hold the button and speak.'))).catch((e) => onError(e.message));
      }
      setRecording(true);
      setSeconds(0);
      timers.current = [window.setInterval(() => setSeconds((s) => s + 1), 1000), window.setTimeout(end, MAX_CLIP_MS)];
    } catch (e) {
      onError((e as Error).name === 'NotAllowedError' ? 'Allow microphone access to speak.' : (e as Error).message);
    }
  };

  function end() {
    timers.current.forEach((t) => (clearInterval(t), clearTimeout(t)));
    stopRef.current?.();
    stopRef.current = null;
    setRecording(false);
  }

  return (
    <button
      type="button"
      aria-label={recording ? listeningLabel : label}
      aria-pressed={recording}
      disabled={disabled}
      onPointerDown={(e) => {
        e.preventDefault();
        (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
        begin();
      }}
      onPointerUp={end}
      onPointerCancel={end}
      onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && !e.repeat && (e.preventDefault(), begin())}
      onKeyUp={(e) => (e.key === ' ' || e.key === 'Enter') && end()}
      onContextMenu={(e) => e.preventDefault()}
      className={`relative flex h-14 w-14 shrink-0 touch-none select-none items-center justify-center rounded-full transition-transform disabled:opacity-50 ${
        recording ? 'recording scale-110 bg-lal text-white' : 'bg-indigo text-white'
      }`}
    >
      <svg aria-hidden width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" />
        <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
      </svg>
      {recording && <span className="absolute -top-7 rounded-full bg-ink px-2 py-0.5 text-[12px] text-white">0:{String(seconds).padStart(2, '0')}</span>}
    </button>
  );
}
