import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { badRequest } from '../../shared/errors';
import { requireAuth } from '../auth/auth.middleware';
import type { VoiceService } from './voice.service';

const TtsBody = z.object({ text: z.string().min(1).max(1500), lang: z.enum(['ur', 'en']) });

export function voiceRoutes(voice: VoiceService | null) {
  const r = Router();
  const limiter = rateLimit({ windowMs: 60_000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false });

  // Replay any message as audio (Polly → MP3 → presigned URL).
  r.post('/voice/tts', requireAuth, limiter, async (req, res) => {
    if (!voice) throw badRequest('Server voice is off (VOICE_PROVIDER=browser); the browser speaks instead.');
    const { text, lang } = TtsBody.parse(req.body);
    res.json({ audioUrl: await voice.speak(text, lang) });
  });

  return r;
}
