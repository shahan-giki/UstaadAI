import { z } from 'zod';
import type { LlmProvider } from '../ai/llm';
import { callJson } from '../ai/jsonCall';
import { transcriptCleanupSystem } from '../ai/prompts/transcriptCleanup';
import { badRequest } from '../../shared/errors';
import type { SpeechOutput } from '../training/training.service';
import type { AudioTurnHandler } from '../training/training.routes';
import type { SpeechToText, TextToSpeech } from './speech.adapters';

const Cleaned = z.object({ text: z.string().min(1).max(1000) });

/** Voice pipeline used by the training module: audio → text (+ LLM cleanup), and text → playable audio URL. */
export class VoiceService implements AudioTurnHandler, SpeechOutput {
  constructor(
    private stt: SpeechToText,
    private tts: TextToSpeech,
    private llm: LlmProvider,
  ) {}

  async transcribe(audio: Buffer, _mimetype: string, target: 'ur' | 'roman_ur' | 'en') {
    const raw = await this.stt.transcribe(audio, target === 'en' ? 'en' : 'ur');
    if (!raw) throw badRequest('No speech was heard. Hold the mic button and speak clearly.');
    if (target === 'en') return { text: raw, raw };
    const cleaned = await callJson(
      this.llm,
      { task: 'transcript_cleanup', system: transcriptCleanupSystem(target), messages: [{ role: 'user', text: raw }], temperature: 0, maxTokens: 300, tier: 'fast', meta: { raw } },
      Cleaned,
    );
    return { text: cleaned.text, raw };
  }

  speak(text: string, lang: 'ur' | 'en') {
    return this.tts.synthesize(text, lang);
  }
}
