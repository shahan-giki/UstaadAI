/**
 * Voice I/O for the chat.
 * VOICE_PROVIDER=aws     → record with MediaRecorder (webm/opus), server transcribes (Transcribe hi-IN / en-US) and speaks (Polly MP3 URL).
 * VOICE_PROVIDER=browser → Web Speech API in the browser: SpeechRecognition (ur-PK / en-US) + speechSynthesis. Free, Chrome-only.
 */

type SR = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
};

export function speechRecognitionCtor(): (new () => SR) | null {
  const w = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export const canRecordAudio = () => typeof window !== 'undefined' && 'MediaRecorder' in window && !!navigator.mediaDevices?.getUserMedia;

export const MAX_CLIP_MS = 30_000;

/** Hold-to-talk with the browser recognizer. Resolves with the final transcript when stop() is called. */
export function startBrowserRecognition(lang: 'ur' | 'en') {
  const Ctor = speechRecognitionCtor();
  if (!Ctor) throw new Error('Voice typing needs Google Chrome on Android or desktop.');
  const rec = new Ctor();
  rec.lang = lang === 'ur' ? 'ur-PK' : 'en-US';
  rec.interimResults = true;
  rec.continuous = true;
  rec.maxAlternatives = 1;
  let text = '';
  let interim = '';
  let resolveDone: (t: string) => void;
  let rejectDone: (e: Error) => void;
  const done = new Promise<string>((res, rej) => ((resolveDone = res), (rejectDone = rej)));
  rec.onresult = (e) => {
    text = '';
    interim = '';
    for (let i = 0; i < e.results.length; i++) {
      const r = e.results[i];
      if (r.isFinal) text += r[0].transcript + ' ';
      else interim += r[0].transcript;
    }
  };
  rec.onerror = (e) => (e.error === 'no-speech' || e.error === 'aborted' ? resolveDone('') : rejectDone(new Error(`Mic error: ${e.error}`)));
  rec.onend = () => resolveDone((text + interim).trim());
  rec.start();
  return { stop: () => rec.stop(), result: done };
}

/** Hold-to-talk with MediaRecorder; the server transcribes. */
export async function startRecorder() {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, noiseSuppression: true, echoCancellation: true } });
  const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' : '';
  const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
  const parts: Blob[] = [];
  rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
  const result = new Promise<Blob>((resolve) => {
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      resolve(new Blob(parts, { type: rec.mimeType || 'audio/webm' }));
    };
  });
  rec.start();
  return { stop: () => rec.state !== 'inactive' && rec.stop(), result };
}

let current: HTMLAudioElement | null = null;

export function stopSpeaking() {
  current?.pause();
  current = null;
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}

function pickVoice(langs: string[]): SpeechSynthesisVoice | undefined {
  const voices = speechSynthesis.getVoices();
  for (const l of langs) {
    const v = voices.find((x) => x.lang.toLowerCase().replace('_', '-').startsWith(l));
    if (v) return v;
  }
}

/** Speak an AI reply: server MP3 if we have one, otherwise the browser voice. */
export async function speakReply(opts: { audioUrl?: string | null; displayText: string; speakText?: string | null; lang: 'ur' | 'en' }) {
  stopSpeaking();
  if (opts.audioUrl) {
    current = new Audio(opts.audioUrl);
    await current.play().catch(() => {});
    return;
  }
  if (!('speechSynthesis' in window)) return;
  const isDevanagari = /[ऀ-ॿ]/.test(opts.speakText ?? '');
  // Urdu: an Urdu voice reads display text; else a Hindi voice reads the Devanagari speak_text (sounds like spoken Urdu).
  let text = opts.displayText;
  let voice: SpeechSynthesisVoice | undefined;
  if (opts.lang === 'en') voice = pickVoice(['en-in', 'en-gb', 'en-us', 'en']);
  else {
    voice = pickVoice(['ur']);
    if (!voice && isDevanagari) {
      voice = pickVoice(['hi']);
      text = opts.speakText!;
    }
    if (!voice) voice = pickVoice(['hi']);
  }
  const u = new SpeechSynthesisUtterance(text);
  if (voice) {
    u.voice = voice;
    u.lang = voice.lang;
  }
  u.rate = 0.95;
  speechSynthesis.speak(u);
}
