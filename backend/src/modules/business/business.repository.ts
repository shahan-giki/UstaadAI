import type { Db } from '../../shared/db';

export const INDUSTRIES = ['retail_clothing', 'electronics', 'restaurant', 'pharmacy', 'salon', 'general'] as const;
export type Industry = (typeof INDUSTRIES)[number];

export interface BusinessRow {
  id: string;
  name: string;
  industry: Industry;
  city: string | null;
  logo_key: string | null;
  code: string;
  is_sample: boolean;
  created_at: string;
}

export interface ShopProfile extends BusinessRow {
  owner_name: string | null;
  policy_count: number;
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export class BusinessRepository {
  constructor(private db: Db) {}

  async findById(id: string): Promise<BusinessRow | null> {
    const r = await this.db.query<BusinessRow>('SELECT * FROM businesses WHERE id = $1', [id]);
    return r.rows[0] ?? null;
  }

  /** Shop row plus the owner's name and how many rule documents exist. Safe for any signed-in member. */
  async profile(id: string): Promise<ShopProfile | null> {
    const r = await this.db.query<ShopProfile>(
      `SELECT b.*,
          (SELECT u.name FROM users u WHERE u.business_id = b.id AND u.role = 'owner' ORDER BY u.created_at LIMIT 1) AS owner_name,
          (SELECT COUNT(*)::int FROM policies p WHERE p.business_id = b.id) AS policy_count
       FROM businesses b WHERE b.id = $1`,
      [id],
    );
    const row = r.rows[0];
    if (!row) return null;
    return { ...row, policy_count: Number(row.policy_count) };
  }

  async findByName(name: string): Promise<BusinessRow | null> {
    const r = await this.db.query<BusinessRow>('SELECT * FROM businesses WHERE name = $1', [name]);
    return r.rows[0] ?? null;
  }

  async create(b: { name: string; industry: Industry; city?: string; isSample: boolean }): Promise<BusinessRow> {
    const code = await this.unusedCode();
    const r = await this.db.query<BusinessRow>(
      'INSERT INTO businesses (name, industry, city, is_sample, code) VALUES ($1,$2,$3,$4,$5) RETURNING *',
      [b.name, b.industry, b.city ?? null, b.isSample, code],
    );
    return r.rows[0];
  }

  /** The code the owner reads out, or the owner's phone with punctuation ignored. */
  async findByShopKey(raw: string): Promise<BusinessRow | null> {
    const key = raw.trim();
    if (!key) return null;
    const byCode = await this.db.query<BusinessRow>('SELECT * FROM businesses WHERE lower(code) = lower($1)', [key]);
    if (byCode.rows[0]) return byCode.rows[0];
    const digits = key.replace(/\D/g, '');
    if (digits.length < 7) return null;
    const byPhone = await this.db.query<BusinessRow>(
      `SELECT b.* FROM businesses b
         JOIN users u ON u.business_id = b.id AND u.role = 'owner'
        WHERE regexp_replace(coalesce(u.phone, ''), '\\D', '', 'g') = $1
        LIMIT 1`,
      [digits],
    );
    return byPhone.rows[0] ?? null;
  }

  private async unusedCode(): Promise<string> {
    for (let i = 0; i < 30; i++) {
      let code = '';
      for (let n = 0; n < 6; n++) code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
      const taken = await this.db.query('SELECT 1 FROM businesses WHERE lower(code) = lower($1)', [code]);
      if (!taken.rows.length) return code;
    }
    throw new Error('No free shop code');
  }

  async update(id: string, patch: { name?: string; industry?: Industry; city?: string | null }): Promise<BusinessRow> {
    const r = await this.db.query<BusinessRow>(
      `UPDATE businesses SET name = COALESCE($2, name), industry = COALESCE($3, industry), city = COALESCE($4, city) WHERE id = $1 RETURNING *`,
      [id, patch.name ?? null, patch.industry ?? null, patch.city ?? null],
    );
    return r.rows[0];
  }

  async setLogo(id: string, key: string): Promise<BusinessRow> {
    const r = await this.db.query<BusinessRow>('UPDATE businesses SET logo_key = $2 WHERE id = $1 RETURNING *', [id, key]);
    return r.rows[0];
  }
}
