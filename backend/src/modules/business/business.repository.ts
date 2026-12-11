import type { Db } from '../../shared/db';

export type Industry = 'retail_clothing' | 'restaurant' | 'pharmacy' | 'general';

export interface BusinessRow {
  id: string;
  name: string;
  industry: Industry;
  city: string | null;
  is_sample: boolean;
  created_at: string;
}

export class BusinessRepository {
  constructor(private db: Db) {}

  async findById(id: string): Promise<BusinessRow | null> {
    const r = await this.db.query<BusinessRow>('SELECT * FROM businesses WHERE id = $1', [id]);
    return r.rows[0] ?? null;
  }

  async findByName(name: string): Promise<BusinessRow | null> {
    const r = await this.db.query<BusinessRow>('SELECT * FROM businesses WHERE name = $1', [name]);
    return r.rows[0] ?? null;
  }

  async create(b: { name: string; industry: Industry; city?: string; isSample: boolean }): Promise<BusinessRow> {
    const r = await this.db.query<BusinessRow>('INSERT INTO businesses (name, industry, city, is_sample) VALUES ($1,$2,$3,$4) RETURNING *', [b.name, b.industry, b.city ?? null, b.isSample]);
    return r.rows[0];
  }

  async update(id: string, patch: { name?: string; industry?: Industry; city?: string | null }): Promise<BusinessRow> {
    const r = await this.db.query<BusinessRow>(
      `UPDATE businesses SET name = COALESCE($2, name), industry = COALESCE($3, industry), city = COALESCE($4, city) WHERE id = $1 RETURNING *`,
      [id, patch.name ?? null, patch.industry ?? null, patch.city ?? null],
    );
    return r.rows[0];
  }
}
