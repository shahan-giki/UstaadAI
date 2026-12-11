import { notFound } from '../../shared/errors';
import type { FileStorage } from '../../shared/storage';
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
    private storage: FileStorage,
  ) {}

  private async withPhoto<T extends { photo_key: string | null }>(row: T) {
    const { photo_key, ...rest } = row;
    return { ...rest, photo_url: photo_key ? await this.storage.url(photo_key) : null };
  }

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

  async employeeSummaries(businessId: string) {
    const rows = await this.repo.employeeSummaries(businessId);
    return Promise.all(rows.map((row) => this.withPhoto(row)));
  }

  async employeeProgress(businessId: string, employeeId: string) {
    const employee = await this.users.findEmployee(businessId, employeeId);
    if (!employee) throw notFound('Employee');
    const [sessions, criteria, topics] = await Promise.all([
      this.repo.sessionsForEmployee(employeeId),
      this.repo.criterionAverages(businessId, employeeId),
      this.repo.topicAverages(businessId, employeeId),
    ]);
    const shown = await Promise.all(
      sessions.map(async (s) => {
        const { video_key, ...rest } = s;
        return { ...rest, video_url: video_key ? await this.storage.url(video_key) : null };
      }),
    );
    return { employee: await this.withPhoto(employee), sessions: shown, weakestCriteria: criteria.slice(0, 3), topics };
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
