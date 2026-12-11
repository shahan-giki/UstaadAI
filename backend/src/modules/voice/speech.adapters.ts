import { randomUUID } from 'node:crypto';
import { TranscribeStreamingClient, StartStreamTranscriptionCommand, type LanguageCode } from '@aws-sdk/client-transcribe-streaming';
import { PollyClient, SynthesizeSpeechCommand, type VoiceId, type LanguageCode as PollyLang } from '@aws-sdk/client-polly';
import { AppError } from '../../shared/errors';
import { logger } from '../../shared/logger';
import type { FileStorage } from '../../shared/storage';
import { SAMPLE_RATE, toPcm16k } from './audio';

/** Adapter interfaces: the rest of the app never imports an AWS voice SDK directly. */
export interface SpeechToText {
  transcribe(audio: Buffer, lang: 'ur' | 'en'): Promise<string>;
}
export interface TextToSpeech {
  /** Returns a URL the browser can play. */
  synthesize(text: string, lang: 'ur' | 'en'): Promise<string>;
}

/**
 * Amazon Transcribe Streaming. Transcribe has no Urdu, so Urdu speech is transcribed as Hindi (hi-IN) —
 * spoken Urdu and Hindi are very close — and the LLM cleans the result up into Urdu/Roman Urdu afterwards.
 */
export class TranscribeAdapter implements SpeechToText {
  private client: TranscribeStreamingClient;
  constructor(
    region: string,
    private langs: { ur: string; en: string },
  ) {
    this.client = new TranscribeStreamingClient({ region });
  }

  async transcribe(audio: Buffer, lang: 'ur' | 'en'): Promise<string> {
    const t0 = Date.now();
    const pcm = await toPcm16k(audio);
    const t1 = Date.now();
    async function* audioStream() {
      const CHUNK = 8 * 1024; // ~0.25 s of 16 kHz 16-bit mono
      for (let i = 0; i < pcm.length; i += CHUNK) yield { AudioEvent: { AudioChunk: pcm.subarray(i, i + CHUNK) } };
    }
    try {
      const res = await this.client.send(
        new StartStreamTranscriptionCommand({
          LanguageCode: this.langs[lang] as LanguageCode,
          MediaEncoding: 'pcm',
          MediaSampleRateHertz: SAMPLE_RATE,
          AudioStream: audioStream(),
        }),
      );
      const parts: string[] = [];
      for await (const ev of res.TranscriptResultStream ?? []) {
        for (const r of ev.TranscriptEvent?.Transcript?.Results ?? []) {
          if (!r.IsPartial && r.Alternatives?.[0]?.Transcript) parts.push(r.Alternatives[0].Transcript);
        }
      }
      const text = parts.join(' ').trim();
      logger.info('transcribe', { lang: this.langs[lang], ffmpegMs: t1 - t0, transcribeMs: Date.now() - t1, seconds: +(pcm.length / (SAMPLE_RATE * 2)).toFixed(1), chars: text.length });
      return text;
    } catch (err) {
      const e = err as { name?: string; message?: string };
      logger.error('transcribe.error', { name: e.name, message: e.message });
      throw new AppError(502, 'stt_failed', 'Could not understand the recording. Please try again or type your reply.');
    }
  }
}

/** Amazon Polly. No Urdu voice exists, so Urdu uses a Hindi neural voice reading the Devanagari `speak_text`. */
export class PollyAdapter implements TextToSpeech {
  private client: PollyClient;
  constructor(
    region: string,
    private voices: { ur: string; en: string },
    private storage: FileStorage,
  ) {
    this.client = new PollyClient({ region });
  }

  async synthesize(text: string, lang: 'ur' | 'en'): Promise<string> {
    const t0 = Date.now();
    try {
      const res = await this.client.send(
        new SynthesizeSpeechCommand({
          Engine: 'neural',
          OutputFormat: 'mp3',
          VoiceId: this.voices[lang] as VoiceId,
          LanguageCode: (lang === 'ur' ? 'hi-IN' : undefined) as PollyLang | undefined,
          Text: text.slice(0, 1500),
        }),
      );
      const bytes = Buffer.from(await res.AudioStream!.transformToByteArray());
      // audio/ prefix: S3 lifecycle rule deletes these after 1 day.
      const key = `audio/${new Date().toISOString().slice(0, 10)}/${randomUUID()}.mp3`;
      await this.storage.put(key, bytes, 'audio/mpeg');
      logger.info('polly', { lang, ms: Date.now() - t0, bytes: bytes.length });
      return this.storage.url(key, 900);
    } catch (err) {
      const e = err as { name?: string; message?: string };
      logger.error('polly.error', { name: e.name, message: e.message });
      throw new AppError(502, 'tts_failed', 'Could not create the voice reply.');
    }
  }
}
