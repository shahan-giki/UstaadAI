import { Router } from 'express';
import { z } from 'zod';
import { auth, requireOwner } from '../auth/auth.middleware';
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

export function employeeRoutes(service: EmployeeService, reporting: ReportingService) {
  const r = Router();

  r.get('/employees', requireOwner, async (req, res) => {
    res.json({ employees: await reporting.employeeSummaries(auth(req).businessId) });
  });

  r.post('/employees', requireOwner, async (req, res) => {
    const employee = await service.create(auth(req).businessId, CreateBody.parse(req.body));
    res.status(201).json({ employee });
  });

  r.get('/employees/:id/progress', requireOwner, async (req, res) => {
    res.json(await reporting.employeeProgress(auth(req).businessId, String(req.params.id)));
  });

  // Owner confirms. The AI only ever sets 'suggested_ready'.
  r.post('/employees/:id/readiness', requireOwner, async (req, res) => {
    const { status } = ReadinessBody.parse(req.body);
    res.json({ employee: await service.confirmReadiness(auth(req).businessId, String(req.params.id), status) });
  });

  return r;
}
