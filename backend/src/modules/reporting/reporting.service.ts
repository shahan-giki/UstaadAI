import { notFound } from '../../shared/errors';
import type { AppEvents } from '../../shared/eventBus';
import { logger } from '../../shared/logger';
import type { UserRepository } from '../auth/user.repository';
import { readinessAfterAiSuggestion } from '../employee/employee.domain';
import type { ReportingRepository } from './reporting.repository';

/** A single good session is not enough evidence: the AI suggests "ready" only from a strong latest score. */
const READY_SCORE = 75;

export class ReportingService {
  constructor(
    private repo: ReportingRepository,
    private users: UserRepository,
  ) {}

  /** Observer: runs on 'session.evaluated'. Records the AI *suggestion* only. */
  async onSessionEvaluated(e: AppEvents['session.evaluated']) {
    const user = await this.users.findById(e.employeeId);
    if (!user) return;
    const suggestion = e.readinessSuggestion === 'suggested_ready' && e.overallScore >= READY_SCORE ? 'suggested_ready' : 'needs_more_training';
    const next = readinessAfterAiSuggestion(user.readiness_status, suggestion);
    if (next !== user.readiness_status) {
      await this.users.setReadiness(user.id, next);
      logger.info('AI readiness suggestion recorded', { employeeId: user.id, from: user.readiness_status, to: next });
    }
  }

  employeeSummaries(businessId: string) {
    return this.repo.employeeSummaries(businessId);
  }

  async employeeProgress(businessId: string, employeeId: string) {
    const employee = await this.users.findEmployee(businessId, employeeId);
    if (!employee) throw notFound('Employee');
    const [sessions, criteria, topics] = await Promise.all([
      this.repo.sessionsForEmployee(employeeId),
      this.repo.criterionAverages(businessId, employeeId),
      this.repo.topicAverages(businessId, employeeId),
    ]);
    return { employee, sessions, weakestCriteria: criteria.slice(0, 3), topics };
  }

  async overview(businessId: string) {
    const [counts, criteria, topics] = await Promise.all([
      this.repo.overviewCounts(businessId),
      this.repo.criterionAverages(businessId),
      this.repo.topicAverages(businessId),
    ]);
    const completionPct = counts.employees ? Math.round((counts.employees_trained * 100) / counts.employees) : 0;
    return { ...counts, completion_pct: completionPct, weakest_criteria: criteria.slice(0, 3), weakest_topics: topics.slice(0, 3) };
  }
}
