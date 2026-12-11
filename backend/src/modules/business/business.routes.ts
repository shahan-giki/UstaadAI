import { Router } from 'express';
import { z } from 'zod';
import { notFound } from '../../shared/errors';
import { auth, requireAuth, requireOwner } from '../auth/auth.middleware';
import type { BusinessRepository } from './business.repository';

const PatchBody = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  industry: z.enum(['retail_clothing', 'restaurant', 'pharmacy', 'general']).optional(),
  city: z.string().trim().max(80).optional(),
});

// Thin module: no business rules beyond validation, so routes talk to the repository directly.
export function businessRoutes(repo: BusinessRepository) {
  const r = Router();

  r.get('/business', requireAuth, async (req, res) => {
    const b = await repo.findById(auth(req).businessId);
    if (!b) throw notFound('Business');
    res.json({ business: b });
  });

  r.patch('/business', requireOwner, async (req, res) => {
    const patch = PatchBody.parse(req.body);
    res.json({ business: await repo.update(auth(req).businessId, patch) });
  });

  return r;
}
