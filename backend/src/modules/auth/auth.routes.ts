import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { unauthorized } from '../../shared/errors';
import { auth, requireAuth } from './auth.middleware';
import type { AuthService } from './auth.service';
import type { UserRepository } from './user.repository';

const LoginBody = z.object({ email: z.email(), password: z.string().min(1).max(200) });
const PrefsBody = z.object({ preferredLanguage: z.enum(['ur', 'roman_ur', 'en']) });

export function authRoutes(service: AuthService, users: UserRepository) {
  const r = Router();
  const loginLimiter = rateLimit({ windowMs: 15 * 60_000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false });

  r.post('/auth/login', loginLimiter, async (req, res) => {
    const { email, password } = LoginBody.parse(req.body);
    const user = await service.login(email, password);
    await new Promise<void>((ok, fail) => req.session.regenerate((e) => (e ? fail(e) : ok())));
    req.session.userId = user.id;
    req.session.businessId = user.business_id;
    req.session.role = user.role;
    res.json({ user });
  });

  r.post('/auth/logout', (req, res) => {
    req.session.destroy(() => {
      res.clearCookie('sp.sid');
      res.status(204).end();
    });
  });

  r.get('/auth/me', requireAuth, async (req, res) => {
    const user = await service.me(auth(req).userId);
    if (!user) throw unauthorized();
    res.json({ user });
  });

  r.patch('/auth/me', requireAuth, async (req, res) => {
    const { preferredLanguage } = PrefsBody.parse(req.body);
    await users.setLanguage(auth(req).userId, preferredLanguage);
    res.json({ user: await service.me(auth(req).userId) });
  });

  return r;
}
