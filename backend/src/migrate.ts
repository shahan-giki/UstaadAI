import { loadConfig } from './config';
import { createDb } from './shared/db';
import { runMigrations } from './shared/migrations';

const config = loadConfig();
const db = await createDb(config.DATABASE_URL);
await runMigrations(db);
await db.end();
console.log('Migrations up to date');
