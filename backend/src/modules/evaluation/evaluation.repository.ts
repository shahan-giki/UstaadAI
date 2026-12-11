import type { Db } from '../../shared/db';
import type { EvaluationResult } from './evaluation.schema';

export interface EvaluationRow extends EvaluationResult {
  id: string;
  session_id: string;
  created_at: string;
}

export class EvaluationRepository {
  constructor(private db: Db) {}

  async save(sessionId: string, e: EvaluationResult): Promise<EvaluationRow> {
    const r = await this.db.query<EvaluationRow>(
      `INSERT INTO evaluations (session_id, overall_score, rubric, strengths, improvements, better_reply_example, policy_violations, english_feedback, readiness_suggestion)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       ON CONFLICT (session_id) DO UPDATE SET overall_score = EXCLUDED.overall_score, rubric = EXCLUDED.rubric, strengths = EXCLUDED.strengths,
         improvements = EXCLUDED.improvements, better_reply_example = EXCLUDED.better_reply_example, policy_violations = EXCLUDED.policy_violations,
         english_feedback = EXCLUDED.english_feedback, readiness_suggestion = EXCLUDED.readiness_suggestion
       RETURNING *`,
      [
        sessionId,
        Math.round(e.overall_score),
        JSON.stringify(e.rubric),
        JSON.stringify(e.strengths),
        JSON.stringify(e.improvements),
        e.better_reply_example,
        JSON.stringify(e.policy_violations),
        e.english_feedback ? JSON.stringify(e.english_feedback) : null,
        e.readiness_suggestion,
      ],
    );
    return r.rows[0];
  }

  async getBySession(sessionId: string): Promise<EvaluationRow | null> {
    const r = await this.db.query<EvaluationRow>('SELECT * FROM evaluations WHERE session_id = $1', [sessionId]);
    return r.rows[0] ?? null;
  }
}
