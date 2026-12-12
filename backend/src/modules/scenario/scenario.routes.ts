import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { auth, requireOwner } from '../auth/auth.middleware';
import { ScenarioFactory, SCENARIO_TYPES } from './scenario.factory';
import { PersonaSchema } from './scenario.schema';
import type { ScenarioService } from './scenario.service';

const GenerateBody = z.object({ count: z.number().int().min(1).max(8).default(5), type: z.enum(SCENARIO_TYPES).optional() });
const IncidentBody = z.object({ incident: z.string().trim().min(20).max(500) });
const ListQuery = z.object({ status: z.enum(['pending_approval', 'approved', 'rejected']).optional() });
const EditBody = z
  .object({
    title: z.string().trim().min(3).max(140),
    situation_ur: z.string().trim().min(10).max(1200),
    situation_roman: z.string().trim().min(10).max(1200),
    persona: PersonaSchema,
    expected_behaviour: z.array(z.string().trim().min(2).max(300)).min(1).max(8),
  })
  .partial();

export function scenarioRoutes(service: ScenarioService) {
  const r = Router();
  const aiLimiter = rateLimit({ windowMs: 60_000, limit: 6, standardHeaders: 'draft-7', legacyHeaders: false });

  r.get('/scenarios/types', requireOwner, (_req, res) => {
    res.json({ types: ScenarioFactory.all().map((t) => ({ type: t.type, label: t.label, mode: t.mode })) });
  });

  r.get('/scenarios', requireOwner, async (req, res) => {
    const { status } = ListQuery.parse(req.query);
    res.json({ scenarios: await service.list(auth(req).businessId, status) });
  });

  r.post('/scenarios/incident', requireOwner, aiLimiter, async (req, res) => {
    const { incident } = IncidentBody.parse(req.body);
    res.status(201).json({ scenario: await service.fromIncident(auth(req).businessId, incident) });
  });

  r.post('/scenarios/generate', requireOwner, aiLimiter, async (req, res) => {
    const { count, type } = GenerateBody.parse(req.body ?? {});
    res.status(201).json({ scenarios: await service.generate(auth(req).businessId, count, type) });
  });

  r.patch('/scenarios/:id', requireOwner, async (req, res) => {
    res.json({ scenario: await service.edit(auth(req).businessId, String(req.params.id), EditBody.parse(req.body)) });
  });

  r.post('/scenarios/:id/approve', requireOwner, async (req, res) => {
    const a = auth(req);
    res.json({ scenario: await service.setStatus(a.businessId, String(req.params.id), 'approved', a.userId) });
  });

  r.post('/scenarios/:id/reject', requireOwner, async (req, res) => {
    const a = auth(req);
    res.json({ scenario: await service.setStatus(a.businessId, String(req.params.id), 'rejected', a.userId) });
  });

  return r;
}
