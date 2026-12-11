import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { badRequest, notFound } from '../../shared/errors';
import type { FileStorage } from '../../shared/storage';
import { auth, requireAuth, requireOwner } from '../auth/auth.middleware';
import type { OnboardingService } from '../auth/onboarding.service';
import { INDUSTRIES, type BusinessRepository, type BusinessRow } from './business.repository';

const PatchBody = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  industry: z.enum(INDUSTRIES).optional(),
  city: z.string().trim().max(80).optional(),
});
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024, files: 1 } });

// Thin module: no business rules beyond validation, so routes talk to the repository directly.
export function businessRoutes(repo: BusinessRepository, onboarding: OnboardingService, storage: FileStorage) {
  const r = Router();
  const present = async (b: BusinessRow) => {
    const { logo_key, ...rest } = b;
    return { ...rest, logo_url: logo_key ? await storage.url(logo_key) : null };
  };

  r.get('/business', requireAuth, async (req, res) => {
    const b = await repo.findById(auth(req).businessId);
    if (!b) throw notFound('Business');
    res.json({ business: await present(b) });
  });

  r.patch('/business', requireOwner, async (req, res) => {
    const patch = PatchBody.parse(req.body);
    res.json({ business: await present(await repo.update(auth(req).businessId, patch)) });
  });

  r.post('/business/logo', requireOwner, upload.single('logo'), async (req, res) => {
    if (!req.file) throw badRequest('Choose a logo');
    res.json({ business: await present(await onboarding.saveLogo(auth(req).businessId, req.file)) });
  });

  return r;
}
