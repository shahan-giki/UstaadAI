import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { badRequest, notFound } from '../../shared/errors';
import { auth, requireEmployee, requireOwner } from '../auth/auth.middleware';
import type { OnboardingService } from '../auth/onboarding.service';
import type { UserRepository } from '../auth/user.repository';
import type { EmployeeService } from './employee.service';
import type { ReportingService } from '../reporting/reporting.service';

const CreateBody = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.email(),
  password: z.string().min(6).max(100),
  jobTitle: z.string().trim().max(80).optional(),
  preferredLanguage: z.enum(['ur', 'roman_ur', 'en']).default('roman_ur'),
});
const ReadinessBody = z.object({ status: z.enum(['ready', 'needs_more_training']) });
const RetryBody = z.object({ scenarioId: z.uuid(), note: z.string().trim().min(4).max(400) });

const photoUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024, files: 1 } });

export function employeeRoutes(service: EmployeeService, reporting: ReportingService, users: UserRepository, onboarding: OnboardingService) {
  const r = Router();

  r.get('/practice/priorities', requireEmployee, async (req, res) => {
    res.json({ priorities: await service.openPractice(auth(req).userId) });
  });

  r.get('/employees', requireOwner, async (req, res) => {
    res.json({ employees: await reporting.employeeSummaries(auth(req).businessId) });
  });

  r.post('/employees', requireOwner, async (req, res) => {
    const employee = await service.create(auth(req).businessId, CreateBody.parse(req.body));
    res.status(201).json({ employee });
  });

  r.post('/employees/:id/photo', requireOwner, photoUpload.single('photo'), async (req, res) => {
    if (!req.file) throw badRequest('Choose a photo');
    const emp = await users.findEmployee(auth(req).businessId, String(req.params.id));
    if (!emp) throw notFound('Employee');
    const saved = await onboarding.savePhoto(emp.id, req.file);
    res.json({ employee: saved });
  });

  r.get('/employees/:id/progress', requireOwner, async (req, res) => {
    res.json(await reporting.employeeProgress(auth(req).businessId, String(req.params.id)));
  });

  // Owner confirms. The AI only ever sets 'suggested_ready'.
  r.post('/employees/:id/retry', requireOwner, async (req, res) => {
    const body = RetryBody.parse(req.body);
    res.status(201).json(await service.requestRetry(auth(req).businessId, String(req.params.id), body.scenarioId, body.note));
  });

  r.post('/employees/:id/readiness', requireOwner, async (req, res) => {
    const { status } = ReadinessBody.parse(req.body);
    res.json({ employee: await service.confirmReadiness(auth(req).businessId, String(req.params.id), status) });
  });

  return r;
}
