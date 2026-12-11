import type { Db } from '../../shared/db';
import type { GeneratedScenario, Persona } from './scenario.schema';

export type ScenarioStatus = 'pending_approval' | 'approved' | 'rejected';

export interface ScenarioRow {
  id: string;
  business_id: string;
  type: string;
  title: string;
  situation_ur: string;
  situation_roman: string;
  persona: Persona;
  expected_behaviour: string[];
  policy_quotes: string[];
  policy_refs: string[];
  status: ScenarioStatus;
  approved_by: string | null;
  approved_at: string | null;
  is_sample: boolean;
  created_at: string;
}

export class ScenarioRepository {
  constructor(private db: Db) {}

  async insert(businessId: string, s: GeneratedScenario, opts: { policyRefs: string[]; status?: ScenarioStatus; approvedBy?: string; isSample?: boolean }): Promise<ScenarioRow> {
    const approved = opts.status === 'approved';
    const r = await this.db.query<ScenarioRow>(
      `INSERT INTO scenarios (business_id, type, title, situation_ur, situation_roman, persona, expected_behaviour, policy_quotes, policy_refs, status, approved_by, approved_at, is_sample)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::uuid[],$10,$11,${approved ? 'now()' : 'NULL'},$12) RETURNING *`,
      [
        businessId,
        s.type,
        s.title,
        s.situation_ur,
        s.situation_roman,
        JSON.stringify(s.persona),
        JSON.stringify(s.expected_behaviour),
        JSON.stringify(s.policy_quotes),
        opts.policyRefs,
        opts.status ?? 'pending_approval',
        approved ? opts.approvedBy ?? null : null,
        opts.isSample ?? false,
      ],
    );
    return r.rows[0];
  }

  /** Approved scenarios for one employee, one row per title, with their best score. */
  async listForPractice(businessId: string, employeeId: string): Promise<(ScenarioRow & { best_score: number | null; video_completed: boolean })[]> {
    const r = await this.db.query<ScenarioRow & { best_score: number | null; video_completed: boolean }>(
      `SELECT * FROM (
         SELECT DISTINCT ON (lower(btrim(s.title))) s.*,
                stats.best_score,
                COALESCE(stats.video_completed, false) AS video_completed
           FROM scenarios s
           LEFT JOIN LATERAL (
             SELECT MAX(ev.overall_score)::int AS best_score,
                    BOOL_OR(ts.input_mode = 'video' AND ts.video_key IS NOT NULL) AS video_completed
               FROM training_sessions ts
               LEFT JOIN evaluations ev ON ev.session_id = ts.id
              WHERE ts.scenario_id = s.id AND ts.employee_id = $2
           ) stats ON true
          WHERE s.business_id = $1 AND s.status = 'approved'
          ORDER BY lower(btrim(s.title)), s.created_at DESC
       ) deduped
       ORDER BY created_at DESC`,
      [businessId, employeeId],
    );
    return r.rows.map((row) => ({
      ...row,
      best_score: row.best_score == null ? null : Number(row.best_score),
      video_completed: row.video_completed === true,
    }));
  }

  async list(businessId: string, status?: ScenarioStatus): Promise<ScenarioRow[]> {
    const r = await this.db.query<ScenarioRow>(
      `SELECT * FROM scenarios WHERE business_id = $1 AND ($2::text IS NULL OR status = $2)
        ORDER BY CASE status WHEN 'pending_approval' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END, created_at DESC`,
      [businessId, status ?? null],
    );
    return r.rows;
  }

  async get(businessId: string, id: string): Promise<ScenarioRow | null> {
    const r = await this.db.query<ScenarioRow>('SELECT * FROM scenarios WHERE id = $1 AND business_id = $2', [id, businessId]);
    return r.rows[0] ?? null;
  }

  async update(businessId: string, id: string, patch: { title?: string; situation_ur?: string; situation_roman?: string; persona?: Persona; expected_behaviour?: string[] }): Promise<ScenarioRow | null> {
    const r = await this.db.query<ScenarioRow>(
      `UPDATE scenarios SET
         title = COALESCE($3, title),
         situation_ur = COALESCE($4, situation_ur),
         situation_roman = COALESCE($5, situation_roman),
         persona = COALESCE($6::jsonb, persona),
         expected_behaviour = COALESCE($7::jsonb, expected_behaviour)
       WHERE id = $1 AND business_id = $2 RETURNING *`,
      [id, businessId, patch.title ?? null, patch.situation_ur ?? null, patch.situation_roman ?? null, patch.persona ? JSON.stringify(patch.persona) : null, patch.expected_behaviour ? JSON.stringify(patch.expected_behaviour) : null],
    );
    return r.rows[0] ?? null;
  }

  async setStatus(businessId: string, id: string, status: ScenarioStatus, ownerId: string): Promise<ScenarioRow | null> {
    const r = await this.db.query<ScenarioRow>(
      `UPDATE scenarios SET status = $3,
              approved_by = CASE WHEN $3 = 'approved' THEN $4::uuid ELSE NULL END,
              approved_at = CASE WHEN $3 = 'approved' THEN now() ELSE NULL END
        WHERE id = $1 AND business_id = $2 RETURNING *`,
      [id, businessId, status, ownerId],
    );
    return r.rows[0] ?? null;
  }
}
