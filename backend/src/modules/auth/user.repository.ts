import type { Db } from '../../shared/db';

export type Role = 'owner' | 'employee';
export type Language = 'ur' | 'roman_ur' | 'en';
export type Readiness = 'in_training' | 'suggested_ready' | 'ready' | 'needs_more_training';

export interface UserRow {
  id: string;
  business_id: string;
  name: string;
  email: string;
  password_hash: string;
  role: Role;
  preferred_language: Language;
  job_title: string | null;
  readiness_status: Readiness;
  is_sample: boolean;
  photo_key: string | null;
  phone: string | null;
  created_at: string;
}

export type PublicUser = Omit<UserRow, 'password_hash'>;

const PUBLIC_COLS = 'id, business_id, name, email, role, preferred_language, job_title, readiness_status, is_sample, photo_key, phone, created_at';

export class UserRepository {
  constructor(private db: Db) {}

  async findByEmail(email: string): Promise<UserRow | null> {
    const r = await this.db.query<UserRow>('SELECT * FROM users WHERE lower(email) = lower($1)', [email]);
    return r.rows[0] ?? null;
  }

  async findById(id: string): Promise<PublicUser | null> {
    const r = await this.db.query<PublicUser>(`SELECT ${PUBLIC_COLS} FROM users WHERE id = $1`, [id]);
    return r.rows[0] ?? null;
  }

  async findEmployee(businessId: string, id: string): Promise<PublicUser | null> {
    const r = await this.db.query<PublicUser>(`SELECT ${PUBLIC_COLS} FROM users WHERE id = $1 AND business_id = $2 AND role = 'employee'`, [id, businessId]);
    return r.rows[0] ?? null;
  }

  async listEmployees(businessId: string): Promise<PublicUser[]> {
    const r = await this.db.query<PublicUser>(`SELECT ${PUBLIC_COLS} FROM users WHERE business_id = $1 AND role = 'employee' ORDER BY created_at`, [businessId]);
    return r.rows;
  }

  async create(u: { businessId: string; name: string; email: string; passwordHash: string; role: Role; preferredLanguage: Language; jobTitle?: string | null; isSample: boolean; phone?: string | null; pin?: string | null }): Promise<PublicUser> {
    const r = await this.db.query<PublicUser>(
      `INSERT INTO users (business_id, name, email, password_hash, role, preferred_language, job_title, is_sample, phone, pin)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING ${PUBLIC_COLS}`,
      [u.businessId, u.name, u.email, u.passwordHash, u.role, u.preferredLanguage, u.jobTitle ?? null, u.isSample, u.phone ?? null, u.pin ?? null],
    );
    return r.rows[0];
  }

  async findEmployeeInShop(businessId: string, pin: string): Promise<PublicUser | null> {
    const r = await this.db.query<PublicUser>(`SELECT ${PUBLIC_COLS} FROM users WHERE business_id = $1 AND pin = $2 AND role = 'employee'`, [businessId, pin]);
    return r.rows[0] ?? null;
  }

  /** The PIN stays off the public profile. Only the owner's invite uses it, and only for their own shop. */
  async employeeForInvite(businessId: string, id: string): Promise<{ id: string; name: string; pin: string | null } | null> {
    const r = await this.db.query<{ id: string; name: string; pin: string | null }>(
      `SELECT id, name, pin FROM users WHERE id = $1 AND business_id = $2 AND role = 'employee'`,
      [id, businessId],
    );
    return r.rows[0] ?? null;
  }

  async setPin(id: string, pin: string): Promise<void> {
    const r = await this.db.query(`UPDATE users SET pin = $2 WHERE id = $1 AND role = 'employee' RETURNING id`, [id, pin]);
    if (!r.rows.length) throw new Error('Employee PIN was not saved');
  }

  /** Four digits no other employee of this shop already uses. Another shop may use the same digits. */
  async unusedPin(businessId: string): Promise<string> {
    for (let i = 0; i < 30; i++) {
      const pin = String(1000 + Math.floor(Math.random() * 9000));
      const taken = await this.db.query('SELECT 1 FROM users WHERE business_id = $1 AND pin = $2 AND role = $3', [businessId, pin, 'employee']);
      if (!taken.rows.length) return pin;
    }
    throw new Error('No free PIN');
  }

  async setReadiness(id: string, status: Readiness): Promise<void> {
    await this.db.query('UPDATE users SET readiness_status = $2 WHERE id = $1', [id, status]);
  }

  async setLanguage(id: string, lang: Language): Promise<void> {
    await this.db.query('UPDATE users SET preferred_language = $2 WHERE id = $1', [id, lang]);
  }

  async setPhoto(id: string, key: string): Promise<void> {
    await this.db.query('UPDATE users SET photo_key = $2 WHERE id = $1', [id, key]);
  }
}
