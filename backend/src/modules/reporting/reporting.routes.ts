import { Router } from 'express';
import { auth, requireOwner } from '../auth/auth.middleware';
import type { ReportingService } from './reporting.service';

export function reportingRoutes(service: ReportingService) {
  const r = Router();
  r.get('/reports/overview', requireOwner, async (req, res) => {
    res.json(await service.overview(auth(req).businessId));
  });
  return r;
}
