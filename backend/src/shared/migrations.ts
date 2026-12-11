import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Db } from './db';
import { logger } from './logger';

function findMigrationsDir(): string {
  const here = path.dirname(fileURLToPath(import.meta.url));
  // src/shared → ../../migrations (dev) ; dist → ../migrations (built)
  for (const candidate of [path.resolve(here, '../../migrations'), path.resolve(here, '../migrations'), path.resolve('migrations')]) {
    if (fs.existsSync(candidate)) return candidate;
  }
  throw new Error('migrations folder not found');
}

/** Runs every *.sql file in /migrations once, in name order. */
export async function runMigrations(db: Db): Promise<void> {
  await db.query(`CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ DEFAULT now())`);
  const done = new Set((await db.query<{ name: string }>('SELECT name FROM schema_migrations')).rows.map((r) => r.name));
  const dir = findMigrationsDir();
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
    if (done.has(file)) continue;
    const sql = fs.readFileSync(path.join(dir, file), 'utf8');
    const client = await db.connect();
    try {
      await client.query('BEGIN');
      await client.query(sql);
      await client.query('INSERT INTO schema_migrations(name) VALUES ($1)', [file]);
      await client.query('COMMIT');
      logger.info('Applied migration', { file });
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }
}
