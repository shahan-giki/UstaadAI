import { Router, type RequestHandler } from 'express';
import { rateLimit } from 'express-rate-limit';
import multer from 'multer';
import { z } from 'zod';
import { badRequest } from '../../shared/errors';
import { auth, requireEmployee } from '../auth/auth.middleware';
import type { TrainingService } from './training.service';

const StartBody = z.object({
  scenarioId: z.uuid().optional(),
  mode: z.enum(['urdu_roleplay', 'english_practice']).default('urdu_roleplay'),
  inputMode: z.enum(['text', 'voice', 'video']).default('text'),
});
const EnglishStartBody = z.object({ scenarioId: z.uuid().optional(), inputMode: z.enum(['text', 'voice', 'video']).default('text') });
const TurnBody = z.object({ text: z.string().min(1).max(1000), voice: z.boolean().optional() });
const LangBody = z.object({ language: z.enum(['ur', 'roman_ur']) });

/** Speech-to-text for multipart audio turns (wired in the voice module). */
export interface AudioTurnHandler {
  /** target = the session's chat language (Urdu script, Roman Urdu or English). */
  transcribe(audio: Buffer, mimetype: string, target: 'ur' | 'roman_ur' | 'en'): Promise<{ text: string; raw: string }>;
}

const audioUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 } });
const videoUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024, files: 1 } });

export function trainingRoutes(service: TrainingService, stt: AudioTurnHandler | null) {
  const r = Router();
  // Every turn costs Bedrock tokens: cap per user session/IP.
  const aiLimiter = rateLimit({ windowMs: 60_000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false });
  const id = (p: unknown) => z.uuid().parse(p);

  r.get('/training/scenarios', requireEmployee, async (req, res) => {
    res.json({ scenarios: await service.listForPractice(auth(req).businessId, auth(req).userId) });
  });

  r.post('/training/sessions', requireEmployee, aiLimiter, async (req, res) => {
    const b = StartBody.parse(req.body);
    res.status(201).json(await service.start(auth(req).userId, b.mode, b.inputMode, b.scenarioId));
  });

  r.post('/english/sessions', requireEmployee, aiLimiter, async (req, res) => {
    const b = EnglishStartBody.parse(req.body ?? {});
    res.status(201).json(await service.start(auth(req).userId, 'english_practice', b.inputMode, b.scenarioId));
  });

  const getState: RequestHandler = async (req, res) => {
    res.json(await service.state(auth(req).userId, id(req.params.id)));
  };

  const turn: RequestHandler = async (req, res) => {
    const sessionId = id(req.params.id);
    if (req.file) {
      // Voice turn: audio → speech-to-text → same text pipeline
      if (!stt) throw badRequest('Server-side voice is off (VOICE_PROVIDER=browser). Send text instead.');
      const { session } = await service.state(auth(req).userId, sessionId);
      const { text, raw } = await stt.transcribe(req.file.buffer, req.file.mimetype, session.language);
      res.json(await service.turn(auth(req).userId, sessionId, text, { transcriptRaw: raw, voice: true }));
      return;
    }
    const b = TurnBody.parse(req.body);
    res.json(await service.turn(auth(req).userId, sessionId, b.text, { voice: b.voice }));
  };

  const finish: RequestHandler = async (req, res) => {
    res.json(await service.finish(auth(req).userId, id(req.params.id)));
  };

  // Same flow for both modes; /english/... are aliases (section 7).
  for (const base of ['/training/sessions', '/english/sessions']) {
    r.get(`${base}/:id`, requireEmployee, getState);
    r.get(`${base}/:id/result`, requireEmployee, getState);
    r.post(`${base}/:id/turn`, requireEmployee, aiLimiter, audioUpload.single('audio'), turn);
    r.post(`${base}/:id/finish`, requireEmployee, aiLimiter, finish);
  }

  r.post('/training/sessions/:id/video', requireEmployee, videoUpload.single('video'), async (req, res) => {
    if (!req.file) throw badRequest('No video was recorded');
    res.json(await service.attachVideo(auth(req).userId, id(req.params.id), req.file));
  });

  r.patch('/training/sessions/:id/language', requireEmployee, async (req, res) => {
    await service.setLanguage(auth(req).userId, id(req.params.id), LangBody.parse(req.body).language);
    res.status(204).end();
  });

  return r;
}
