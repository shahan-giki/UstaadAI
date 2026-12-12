import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { auth, requireAuth, requireEmployee } from '../auth/auth.middleware';
import type { BusinessRepository } from '../business/business.repository';
import type { UserRepository } from '../auth/user.repository';
import type { HelpService } from './help.service';

const Body = z.object({
  message: z.string().trim().min(1).max(500),
  history: z
    .array(z.object({ role: z.enum(['user', 'assistant']), text: z.string().max(1000) }))
    .max(8)
    .default([]),
});

export function helpRoutes(service: HelpService, users: UserRepository, businesses: BusinessRepository) {
  const r = Router();
  const limiter = rateLimit({ windowMs: 60_000, limit: 20, standardHeaders: 'draft-7', legacyHeaders: false });

  r.post('/help/chat', requireAuth, limiter, async (req, res) => {
    const a = auth(req);
    const body = Body.parse(req.body ?? {});
    const user = await users.findById(a.userId);
    const business = await businesses.findById(a.businessId);
    const language = user?.preferred_language === 'ur' ? 'ur' : 'roman_ur';
    const reply = await service.answer({
      businessId: a.businessId,
      businessName: business?.name ?? 'the shop',
      language,
      message: body.message,
      history: body.history,
    });
    res.json({ reply });
  });

  r.post('/policies/lookup', requireEmployee, limiter, async (req, res) => {
    const a = auth(req);
    const body = Body.parse(req.body ?? {});
    const user = await users.findById(a.userId);
    const business = await businesses.findById(a.businessId);
    const language = user?.preferred_language === 'en' ? 'en' : user?.preferred_language === 'ur' ? 'ur' : 'roman_ur';
    res.json(await service.lookup({ businessId: a.businessId, businessName: business?.name ?? 'the shop', language, message: body.message }));
  });

  return r;
}
