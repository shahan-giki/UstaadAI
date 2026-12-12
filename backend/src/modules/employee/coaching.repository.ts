import type { Db } from '../../shared/db';

export interface OpenPractice {
  scenario_id: string;
  title: string;
  note: string;
  best_score: number;
}

const PASS = 80;

/** The owner's request that a person practise one scenario again. */
export class CoachingRepository {
  constructor(private db: Db) {}

  async assign(businessId: string, employeeId: string, scenarioId: string, note: string): Promise<boolean> {
    const r = await this.db.query(
      `INSERT INTO practice_requests (business_id, employee_id, scenario_id, note)
       SELECT $1, $2, s.id, $4
         FROM scenarios s
        WHERE s.id = $3 AND s.business_id = $1 AND s.status = 'approved'
       ON CONFLICT (employee_id, scenario_id) DO UPDATE SET note = EXCLUDED.note, created_at = now()
       RETURNING id`,
      [businessId, employeeId, scenarioId, note],
    );
    return r.rows.length > 0;
  }

  /** Still required: no evaluated attempt has reached the passing score. */
  async openFor(employeeId: string): Promise<OpenPractice[]> {
    const r = await this.db.query<OpenPractice>(
      `SELECT pr.scenario_id, sc.title, pr.note, COALESCE(MAX(ev.overall_score), 0)::int AS best_score
         FROM practice_requests pr
         JOIN scenarios sc ON sc.id = pr.scenario_id
         LEFT JOIN training_sessions ts ON ts.scenario_id = pr.scenario_id AND ts.employee_id = pr.employee_id
         LEFT JOIN evaluations ev ON ev.session_id = ts.id
        WHERE pr.employee_id = $1
        GROUP BY pr.scenario_id, sc.title, pr.note
       HAVING COALESCE(MAX(ev.overall_score), 0) < $2
        ORDER BY pr.note`,
      [employeeId, PASS],
    );
    return r.rows;
  }
}
