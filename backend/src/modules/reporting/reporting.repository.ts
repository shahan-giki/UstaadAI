import type { Db } from '../../shared/db';

export interface StaffSummaryRow {
  id: string;
  name: string;
  email: string;
  job_title: string | null;
  preferred_language: string;
  readiness_status: string;
  is_sample: boolean;
  photo_key: string | null;
  pin: string | null;
  sessions_total: number;
  sessions_evaluated: number;
  avg_score: number | null;
  last_score: number | null;
}

export interface SessionHistoryRow {
  id: string;
  mode: string;
  input_mode: string;
  status: string;
  started_at: string;
  video_key: string | null;
  scenario_id: string;
  scenario_title: string;
  scenario_type: string;
  overall_score: number | null;
  policy_violations: { what: string; policy_quote: string }[] | null;
  readiness_suggestion: string | null;
}

export class ReportingRepository {
  constructor(private db: Db) {}

  async employeeSummaries(businessId: string): Promise<StaffSummaryRow[]> {
    const r = await this.db.query<StaffSummaryRow>(
      `SELECT u.id, u.name, u.email, u.job_title, u.preferred_language, u.readiness_status, u.is_sample, u.photo_key, u.pin,
              COUNT(ts.id)::int AS sessions_total,
              COUNT(ev.id)::int AS sessions_evaluated,
              ROUND(AVG(ev.overall_score))::int AS avg_score,
              (SELECT e2.overall_score FROM evaluations e2 JOIN training_sessions s2 ON s2.id = e2.session_id
                 WHERE s2.employee_id = u.id ORDER BY e2.created_at DESC LIMIT 1) AS last_score
         FROM users u
         LEFT JOIN training_sessions ts ON ts.employee_id = u.id
         LEFT JOIN evaluations ev ON ev.session_id = ts.id
        WHERE u.business_id = $1 AND u.role = 'employee'
        GROUP BY u.id
        ORDER BY u.created_at`,
      [businessId],
    );
    return r.rows;
  }

  async sessionsForEmployee(employeeId: string): Promise<SessionHistoryRow[]> {
    const r = await this.db.query<SessionHistoryRow>(
      `SELECT ts.id, ts.mode, ts.input_mode, ts.status, ts.started_at, ts.video_key, sc.id AS scenario_id, sc.title AS scenario_title, sc.type AS scenario_type,
              ev.overall_score, ev.policy_violations, ev.readiness_suggestion
         FROM training_sessions ts
         JOIN scenarios sc ON sc.id = ts.scenario_id
         LEFT JOIN evaluations ev ON ev.session_id = ts.id
        WHERE ts.employee_id = $1
        ORDER BY ts.started_at DESC
        LIMIT 50`,
      [employeeId],
    );
    return r.rows;
  }

  /** Average % per rubric criterion: lowest first = what to train next. */
  async criterionAverages(businessId: string, employeeId?: string) {
    const r = await this.db.query<{ criterion: string; pct: number; n: number }>(
      `SELECT c->>'criterion' AS criterion,
              ROUND(AVG((c->>'score')::numeric * 100 / NULLIF((c->>'max')::numeric, 0)))::int AS pct,
              COUNT(*)::int AS n
         FROM evaluations ev
         JOIN training_sessions ts ON ts.id = ev.session_id
         JOIN users u ON u.id = ts.employee_id
         CROSS JOIN LATERAL jsonb_array_elements(ev.rubric) c
        WHERE u.business_id = $1 AND ($2::uuid IS NULL OR u.id = $2::uuid)
        GROUP BY 1
        ORDER BY pct ASC`,
      [businessId, employeeId ?? null],
    );
    return r.rows;
  }

  /** Scenario types (policy topics) with the lowest average score. */
  async topicAverages(businessId: string, employeeId?: string) {
    const r = await this.db.query<{ topic: string; avg_score: number; n: number }>(
      `SELECT sc.type AS topic, ROUND(AVG(ev.overall_score))::int AS avg_score, COUNT(*)::int AS n
         FROM evaluations ev
         JOIN training_sessions ts ON ts.id = ev.session_id
         JOIN scenarios sc ON sc.id = ts.scenario_id
         JOIN users u ON u.id = ts.employee_id
        WHERE u.business_id = $1 AND ($2::uuid IS NULL OR u.id = $2::uuid)
        GROUP BY 1
        ORDER BY avg_score ASC`,
      [businessId, employeeId ?? null],
    );
    return r.rows;
  }

  async overviewCounts(businessId: string) {
    const r = await this.db.query(
      `SELECT
         (SELECT COUNT(*)::int FROM users WHERE business_id = $1 AND role = 'employee') AS employees,
         (SELECT COUNT(DISTINCT ts.employee_id)::int FROM training_sessions ts JOIN evaluations ev ON ev.session_id = ts.id
            JOIN users u ON u.id = ts.employee_id WHERE u.business_id = $1) AS employees_trained,
         (SELECT COUNT(*)::int FROM evaluations ev JOIN training_sessions ts ON ts.id = ev.session_id
            JOIN users u ON u.id = ts.employee_id WHERE u.business_id = $1) AS sessions_evaluated,
         (SELECT ROUND(AVG(ev.overall_score))::int FROM evaluations ev JOIN training_sessions ts ON ts.id = ev.session_id
            JOIN users u ON u.id = ts.employee_id WHERE u.business_id = $1) AS avg_score,
         (SELECT COUNT(*)::int FROM scenarios WHERE business_id = $1 AND status = 'pending_approval') AS scenarios_pending,
         (SELECT COUNT(*)::int FROM scenarios WHERE business_id = $1 AND status = 'approved') AS scenarios_approved,
         (SELECT COUNT(*)::int FROM users WHERE business_id = $1 AND readiness_status = 'suggested_ready') AS awaiting_confirmation`,
      [businessId],
    );
    return r.rows[0];
  }
}
