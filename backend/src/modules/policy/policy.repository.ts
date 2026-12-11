import { type Db, toVector } from '../../shared/db';

export interface PolicyRow {
  id: string;
  business_id: string;
  title: string;
  source: 'typed' | 'upload';
  s3_key: string | null;
  raw_text: string;
  is_sample: boolean;
  created_at: string;
  chunk_count?: number;
}

export interface PolicyChunk {
  id: string;
  policy_id: string;
  content: string;
  distance?: number;
}

export class PolicyRepository {
  constructor(private db: Db) {}

  async create(p: { businessId: string; title: string; source: 'typed' | 'upload'; s3Key?: string | null; rawText: string; isSample: boolean }): Promise<PolicyRow> {
    const r = await this.db.query<PolicyRow>(
      `INSERT INTO policies (business_id, title, source, s3_key, raw_text, is_sample) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [p.businessId, p.title, p.source, p.s3Key ?? null, p.rawText, p.isSample],
    );
    return r.rows[0];
  }

  async all(): Promise<PolicyRow[]> {
    const r = await this.db.query<PolicyRow>('SELECT * FROM policies ORDER BY created_at');
    return r.rows;
  }

  async replaceChunks(policyId: string, businessId: string, chunks: { content: string; embedding: number[] }[]) {
    await this.db.query('DELETE FROM policy_chunks WHERE policy_id = $1', [policyId]);
    await this.addChunks(policyId, businessId, chunks);
  }

  async meta(key: string): Promise<string | null> {
    const r = await this.db.query<{ value: string }>('SELECT value FROM app_meta WHERE key = $1', [key]);
    return r.rows[0]?.value ?? null;
  }

  async setMeta(key: string, value: string): Promise<void> {
    await this.db.query(
      `INSERT INTO app_meta (key, value) VALUES ($1, $2)
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
      [key, value],
    );
  }

  async addChunks(policyId: string, businessId: string, chunks: { content: string; embedding: number[] }[]) {
    for (const [i, c] of chunks.entries()) {
      await this.db.query(`INSERT INTO policy_chunks (policy_id, business_id, chunk_index, content, embedding) VALUES ($1,$2,$3,$4,$5::vector)`, [
        policyId,
        businessId,
        i,
        c.content,
        toVector(c.embedding),
      ]);
    }
  }

  async list(businessId: string): Promise<PolicyRow[]> {
    const r = await this.db.query<PolicyRow>(
      `SELECT p.*, (SELECT COUNT(*)::int FROM policy_chunks c WHERE c.policy_id = p.id) AS chunk_count
         FROM policies p WHERE p.business_id = $1 ORDER BY p.created_at DESC`,
      [businessId],
    );
    return r.rows;
  }

  async delete(businessId: string, id: string): Promise<boolean> {
    const r = await this.db.query('DELETE FROM policies WHERE id = $1 AND business_id = $2', [id, businessId]);
    return (r.rowCount ?? 0) > 0;
  }

  /** Nearest chunks by cosine distance, always scoped to one business. */
  async search(businessId: string, embedding: number[], k: number): Promise<PolicyChunk[]> {
    const r = await this.db.query<PolicyChunk>(
      `SELECT id, policy_id, content, embedding <=> $2::vector AS distance
         FROM policy_chunks WHERE business_id = $1
        ORDER BY embedding <=> $2::vector LIMIT $3`,
      [businessId, toVector(embedding), k],
    );
    return r.rows;
  }

  async countChunks(businessId: string): Promise<number> {
    const r = await this.db.query<{ n: number }>('SELECT COUNT(*)::int AS n FROM policy_chunks WHERE business_id = $1', [businessId]);
    return r.rows[0].n;
  }
}
