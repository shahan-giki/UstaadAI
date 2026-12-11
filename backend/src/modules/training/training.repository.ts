import type { Db } from '../../shared/db';
import type { Language } from '../auth/user.repository';

export type SessionMode = 'urdu_roleplay' | 'english_practice';
export type InputMode = 'text' | 'voice' | 'video';

export const isSpoken = (mode: InputMode) => mode === 'voice' || mode === 'video';

export interface SessionRow {
  id: string;
  scenario_id: string;
  employee_id: string;
  mode: SessionMode;
  input_mode: InputMode;
  language: Language;
  status: 'active' | 'completed' | 'evaluated';
  video_key: string | null;
  started_at: string;
  ended_at: string | null;
}

export interface MessageRow {
  id: string;
  session_id: string;
  role: 'ai' | 'employee';
  display_text: string;
  speak_text: string | null;
  transcript_raw: string | null;
  created_at: string;
}

export class TrainingRepository {
  constructor(private db: Db) {}

  async create(s: { scenarioId: string; employeeId: string; mode: SessionMode; inputMode: InputMode; language: Language }): Promise<SessionRow> {
    const r = await this.db.query<SessionRow>(
      `INSERT INTO training_sessions (scenario_id, employee_id, mode, input_mode, language) VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [s.scenarioId, s.employeeId, s.mode, s.inputMode, s.language],
    );
    return r.rows[0];
  }

  /** Scoped to the owning employee: one employee can never open another's session. */
  async getForEmployee(id: string, employeeId: string): Promise<SessionRow | null> {
    const r = await this.db.query<SessionRow>('SELECT * FROM training_sessions WHERE id = $1 AND employee_id = $2', [id, employeeId]);
    return r.rows[0] ?? null;
  }

  async get(id: string): Promise<SessionRow | null> {
    const r = await this.db.query<SessionRow>('SELECT * FROM training_sessions WHERE id = $1', [id]);
    return r.rows[0] ?? null;
  }

  async addMessage(m: { sessionId: string; role: 'ai' | 'employee'; displayText: string; speakText?: string | null; transcriptRaw?: string | null }): Promise<MessageRow> {
    const r = await this.db.query<MessageRow>(
      `INSERT INTO session_messages (session_id, role, display_text, speak_text, transcript_raw) VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [m.sessionId, m.role, m.displayText, m.speakText ?? null, m.transcriptRaw ?? null],
    );
    return r.rows[0];
  }

  async messages(sessionId: string): Promise<MessageRow[]> {
    const r = await this.db.query<MessageRow>('SELECT * FROM session_messages WHERE session_id = $1 ORDER BY created_at, id', [sessionId]);
    return r.rows;
  }

  async setStatus(id: string, status: SessionRow['status']): Promise<void> {
    await this.db.query(`UPDATE training_sessions SET status = $2, ended_at = COALESCE(ended_at, CASE WHEN $2 <> 'active' THEN now() END) WHERE id = $1`, [id, status]);
  }

  async setLanguage(id: string, language: Language): Promise<void> {
    await this.db.query('UPDATE training_sessions SET language = $2 WHERE id = $1', [id, language]);
  }

  async setInputMode(id: string, inputMode: InputMode): Promise<void> {
    await this.db.query('UPDATE training_sessions SET input_mode = $2 WHERE id = $1', [id, inputMode]);
  }

  async setVideoKey(id: string, key: string): Promise<void> {
    await this.db.query('UPDATE training_sessions SET video_key = $2 WHERE id = $1', [id, key]);
  }
}
