import { Router } from 'express';
import type { Config } from './config';
import type { Db } from './shared/db';
import { EventBus } from './shared/eventBus';
import { UserRepository } from './modules/auth/user.repository';
import { AuthService } from './modules/auth/auth.service';
import { authRoutes } from './modules/auth/auth.routes';
import { BusinessRepository } from './modules/business/business.repository';
import { businessRoutes } from './modules/business/business.routes';
import { EmployeeService } from './modules/employee/employee.service';
import { employeeRoutes } from './modules/employee/employee.routes';
import { ReportingRepository } from './modules/reporting/reporting.repository';
import { ReportingService } from './modules/reporting/reporting.service';
import { reportingRoutes } from './modules/reporting/reporting.routes';
import { seedSampleData } from './seed/seed';

/**
 * Composition root: the only place that knows concrete classes.
 * Order: repositories → providers (adapters) → services → event wiring → routes.
 */
export function buildContainer(config: Config, db: Db) {
  const events = new EventBus();

  // Repositories
  const users = new UserRepository(db);
  const businesses = new BusinessRepository(db);
  const reportingRepo = new ReportingRepository(db);

  // Services
  const authService = new AuthService(users);
  const employeeService = new EmployeeService(users);
  const reporting = new ReportingService(reportingRepo, users);

  // Observer wiring
  events.on('session.evaluated', (e) => reporting.onSessionEvaluated(e));

  const publicRouter = Router();
  publicRouter.get('/config', (_req, res) => {
    res.json({ aiProvider: config.AI_PROVIDER, voiceProvider: config.VOICE_PROVIDER });
  });

  return {
    events,
    routers: [publicRouter, authRoutes(authService, users), businessRoutes(businesses), employeeRoutes(employeeService, reporting), reportingRoutes(reporting)],
    seed: () =>
      seedSampleData({
        businesses,
        users,
        addPolicy: (businessId, title, text, isSample) =>
          db.query(`INSERT INTO policies (business_id, title, source, raw_text, is_sample) VALUES ($1,$2,'typed',$3,$4)`, [businessId, title, text, isSample]),
      }),
  };
}
