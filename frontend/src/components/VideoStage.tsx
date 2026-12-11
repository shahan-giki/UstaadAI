import { useEffect, useRef, useState } from 'react';
import { MAX_CLIP_MS, speechRecognitionCtor, startBrowserRecognition, stopSpeaking } from '../voice';
import { SmartText } from './ui';

interface Props {
  personaName: string;
  caption: string;
  speechLang: 'ur' | 'en';
  disabled?: boolean;
  recordLabel: string;
  stopLabel: string;
  cameraLabel: string;
  customerLabel: string;
  onSpoken: (text: string) => void;
  onListen: () => void;
  onError: (msg: string) => void;
}

/** Customer tile plus the employee's camera. The spoken words are what get scored; the clip stays on this phone. */
export function VideoStage({ personaName, caption, speechLang, disabled, recordLabel, stopLabel, cameraLabel, customerLabel, onSpoken, onListen, onError }: Props) {
  const cam = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const speech = useRef<ReturnType<typeof startBrowserRecognition> | null>(null);
  const [cameraOn, setCameraOn] = useState(false);
  const [recording, setRecording] = useState(false);
  const [clipUrl, setClipUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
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
      })
      .catch(() => onError(speechLang === 'en' ? 'Camera is blocked. Type your reply instead.' : 'Camera band hai. Neeche likh kar jawab dein.'));
    return () => {
      cancelled = true;
      recorder.current?.state === 'recording' && recorder.current.stop();
      speech.current?.stop();
      stream.current?.getTracks().forEach((t) => t.stop());
      stopSpeaking();
    };
    // The error reporter is stable enough for a one-time camera prompt.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (cam.current && stream.current) cam.current.srcObject = stream.current;
  }, [cameraOn]);

  const stop = () => {
    if (recorder.current && recorder.current.state !== 'inactive') recorder.current.stop();
    const pending = speech.current?.result;
    speech.current?.stop();
    speech.current = null;
    setRecording(false);
    pending
      ?.then((text) => (text ? onSpoken(text) : onError(speechLang === 'en' ? 'No speech heard. Record again, or type the reply.' : 'Awaaz nahi suni. Dobara record karein, ya neeche likh dein.')))
      .catch((e: Error) => onError(e.message));
  };

  const start = () => {
    const live = stream.current;
    if (!live || disabled || recording) return;
    stopSpeaking();
    if (speechRecognitionCtor()) {
      try {
        speech.current = startBrowserRecognition(speechLang);
      } catch (e) {
        onError((e as Error).message);
      }
    } else {
      onError(speechLang === 'en' ? 'This browser cannot hear you. Type the reply under the video.' : 'Yeh browser awaz nahi sun sakta. Video ke neeche likh dein.');
    }
    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus') ? 'video/webm;codecs=vp8,opus' : MediaRecorder.isTypeSupported('video/webm') ? 'video/webm' : '';
    const rec = new MediaRecorder(live, mime ? { mimeType: mime } : undefined);
    const parts: Blob[] = [];
    rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
    rec.onstop = () => {
      const blob = new Blob(parts, { type: rec.mimeType || 'video/webm' });
      setClipUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return URL.createObjectURL(blob);
      });
    };
    recorder.current = rec;
    rec.start();
    setRecording(true);
    window.setTimeout(() => {
      if (recorder.current === rec && rec.state === 'recording') stop();
    }, MAX_CLIP_MS);
  };

  return (
    <div className="space-y-2 border-b border-line bg-[#ECEEE8] px-3 py-2">
      <div className="grid grid-cols-2 gap-2">
        <section aria-label={customerLabel} className="relative flex min-h-40 flex-col justify-end overflow-hidden rounded-lg bg-[#1c1917] text-[#f3efe6]">
          <div className="absolute inset-0 flex items-center justify-center">
            <div className={`flex h-16 w-16 items-center justify-center rounded-full bg-[#f3efe6] text-[28px] font-bold text-[#1c1917] ${recording ? '' : 'animate-pulse'}`}>{personaName[0]}</div>
          </div>
          <p className="absolute left-2 top-2 rounded-full bg-lal px-2 py-0.5 text-[12px] font-semibold">LIVE</p>
          <button type="button" onClick={onListen} className="absolute right-1 top-1 min-h-11 rounded-full px-2 text-[13px] font-semibold text-white">
            Suniye
          </button>
          <div className="relative bg-black/60 px-2 py-1.5">
            <SmartText text={caption} className="text-[14px] text-white" />
          </div>
        </section>

        <section aria-label={cameraLabel} className="relative min-h-40 overflow-hidden rounded-2xl bg-ink">
          <video ref={cam} autoPlay muted playsInline className="h-full w-full object-cover" />
          {!cameraOn && <p className="absolute inset-0 flex items-center justify-center px-2 text-center text-[14px] text-white">Camera</p>}
          {recording && <p className="absolute left-2 top-2 rounded-full bg-lal px-2 py-0.5 text-[12px] font-semibold text-white">REC</p>}
        </section>
      </div>

      <button
        type="button"
        onClick={recording ? stop : start}
        disabled={disabled || !cameraOn}
        aria-pressed={recording}
        className={`min-h-12 w-full rounded-xl font-semibold text-white disabled:cursor-not-allowed disabled:opacity-55 ${recording ? 'bg-lal' : 'bg-indigo'}`}
      >
        {recording ? stopLabel : recordLabel}
      </button>

      {clipUrl && (
        <video src={clipUrl} controls className="max-h-36 w-full rounded-xl bg-black" aria-label={cameraLabel} />
      )}
    </div>
  );
}
