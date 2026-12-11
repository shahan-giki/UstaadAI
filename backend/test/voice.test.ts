import { describe, expect, it } from 'vitest';
import { VoiceService } from '../src/modules/voice/voice.service';
import { MockProvider } from '../src/modules/ai/mock.provider';
import type { ChatRequest, LlmProvider } from '../src/modules/ai/llm';

const stt = (text: string) => ({ transcribe: async () => text });
const tts = { synthesize: async (_t: string, lang: 'ur' | 'en') => `/api/files/audio/test-${lang}.mp3` };

describe('VoiceService', () => {
  it('cleans an Urdu (hi-IN) transcript with the LLM and keeps the raw text', async () => {
    const seen: ChatRequest[] = [];
    const llm: LlmProvider = { name: 'spy', embed: async () => [], chat: async (r) => (seen.push(r), '{"text":"Ji main aap ko refund de deta hoon"}') };
    const v = new VoiceService(stt('जी मैं आप को रिफंड दे देता हूँ'), tts, llm);
    const r = await v.transcribe(Buffer.from('x'), 'audio/webm', 'roman_ur');
    expect(r).toEqual({ text: 'Ji main aap ko refund de deta hoon', raw: 'जी मैं आप को रिफंड दे देता हूँ' });
    expect(seen[0].task).toBe('transcript_cleanup');
    expect(seen[0].system).toMatch(/do not add, remove, soften/);
  });

  it('skips cleanup for English', async () => {
    const v = new VoiceService(stt('I can give you exchange'), tts, new MockProvider());
    expect(await v.transcribe(Buffer.from('x'), 'audio/webm', 'en')).toEqual({ text: 'I can give you exchange', raw: 'I can give you exchange' });
  });

  it('rejects silence with a helpful message', async () => {
    const v = new VoiceService(stt(''), tts, new MockProvider());
    await expect(v.transcribe(Buffer.from('x'), 'audio/webm', 'ur')).rejects.toThrow(/No speech/);
  });

  it('returns a playable URL for replies', async () => {
    const v = new VoiceService(stt(''), tts, new MockProvider());
    expect(await v.speak('नमस्ते', 'ur')).toBe('/api/files/audio/test-ur.mp3');
  });
});
