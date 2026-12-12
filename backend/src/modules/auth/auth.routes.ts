import { Router, type Request } from 'express';
import { rateLimit } from 'express-rate-limit';
import multer from 'multer';
import { z } from 'zod';
import { badRequest, unauthorized } from '../../shared/errors';
import type { FileStorage } from '../../shared/storage';
import { auth, requireAuth } from './auth.middleware';
import type { AuthService } from './auth.service';
import type { StaffSignIn } from './staffSignIn';
import { OnboardingService, RegisterPayload } from './onboarding.service';
import type { PublicUser, UserRepository } from './user.repository';

const LoginBody = z.object({ email: z.email(), password: z.string().min(1).max(200) });
const PinBody = z.object({
  shop: z.string().trim().min(3).max(40),
  pin: z.string().trim().min(1).max(32),
});
const PrefsBody = z.object({ preferredLanguage: z.enum(['ur', 'roman_ur', 'en']) });
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 8 * 1024 * 1024, files: 1 } });

async function present(storage: FileStorage, user: PublicUser | null) {
  if (!user) return null;
  const { photo_key, ...rest } = user;
  return { ...rest, photo_url: photo_key ? await storage.url(photo_key) : null };
}

async function startSession(req: Request, user: PublicUser) {
  await new Promise<void>((ok, fail) => req.session.regenerate((e) => (e ? fail(e) : ok())));
  req.session.userId = user.id;
  req.session.businessId = user.business_id;
  req.session.role = user.role;
}

export function authRoutes(service: AuthService, users: UserRepository, onboarding: OnboardingService, storage: FileStorage, staffSignIn: StaffSignIn) {
  const r = Router();
  const loginLimiter = rateLimit({ windowMs: 15 * 60_000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false });

  r.post('/auth/register', loginLimiter, upload.single('policyFile'), async (req, res) => {
    let raw: unknown;
    try {
      raw = JSON.parse(String(req.body?.payload ?? ''));
    } catch {
      throw badRequest('Registration details were not readable');
    }
    const input = RegisterPayload.parse(raw);
    const { user, staff } = await onboarding.register(input, { policyFile: req.file });
    await startSession(req, user);
    res.status(201).json({ user: await present(storage, user), staff: await Promise.all(staff.map((s) => present(storage, s))) });
  });

  r.post('/auth/me/photo', requireAuth, upload.single('photo'), async (req, res) => {
    if (!req.file) throw badRequest('Choose a photo');
    const user = await onboarding.savePhoto(auth(req).userId, req.file);
    res.json({ user: await present(storage, user) });
  });

  r.post('/auth/pin', loginLimiter, async (req, res) => {
    const { shop, pin } = PinBody.parse(req.body);
    const user = await staffSignIn.signIn(shop, pin);
    await startSession(req, user);
    res.json({ user: await present(storage, user) });
  });

  r.post('/auth/login', loginLimiter, async (req, res) => {
    const { email, password } = LoginBody.parse(req.body);
    const user = await service.login(email, password);
    await startSession(req, user);
    res.json({ user: await present(storage, user) });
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
    res.json({ user: await present(storage, user) });
  });

  r.patch('/auth/me', requireAuth, async (req, res) => {
    const { preferredLanguage } = PrefsBody.parse(req.body);
    await users.setLanguage(auth(req).userId, preferredLanguage);
    res.json({ user: await present(storage, await service.me(auth(req).userId)) });
  });

  return r;
}
