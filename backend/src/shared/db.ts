import pg from 'pg';
import fs from 'node:fs';
import path from 'node:path';
import { logger } from './logger';

export type Db = pg.Pool;

/**
 * DATABASE_URL=postgres://…   → real PostgreSQL (docker-compose pgvector image, or RDS)
 * DATABASE_URL=pglite://<dir> → PGlite: Postgres 16 + pgvector compiled to WASM, runs in-process.
 *                               Used for zero-install local dev and tests. Same SQL, same pg Pool API.
 */
export async function createDb(url: string): Promise<Db> {
  if (url.startsWith('pglite://')) {
    const target = url.slice('pglite://'.length);
    const [{ PGlite }, { vector }, { createPgConfig }] = await Promise.all([
      import('@electric-sql/pglite'),
      import('@electric-sql/pglite-pgvector'),
      import('@electric-sql/pglite/node-postgres'),
    ]);
    let dataDir: string | undefined;
    if (target && target !== 'memory') {
      dataDir = path.resolve(target);
      fs.mkdirSync(dataDir, { recursive: true });
    }
    const lite = new PGlite({ dataDir, extensions: { vector } });
    await lite.waitReady;
    logger.info('Using PGlite database', { dataDir: dataDir ?? 'memory' });
    return new pg.Pool(createPgConfig(lite) as unknown as pg.PoolConfig);
  }
  const pool = new pg.Pool({
    connectionString: url,
    max: 10,
    // RDS requires TLS; the RDS CA is not in Node's default store, so verify-less TLS inside the private VPC.
    ssl: /sslmode=require/.test(url) || process.env.PGSSL === 'true' ? { rejectUnauthorized: false } : undefined,
  });
  pool.on('error', (err) => logger.error('pg pool error', { err: String(err) }));
  return pool;
}

/** pgvector literal for a JS number array. */
export const toVector = (v: number[]) => `[${v.join(',')}]`;
