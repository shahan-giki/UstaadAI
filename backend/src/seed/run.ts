import { loadConfig } from '../config';
import { createDb } from '../shared/db';
import { runMigrations } from '../shared/migrations';
import { buildContainer } from '../container';

const config = loadConfig();
const db = await createDb(config.DATABASE_URL);
await runMigrations(db);
await buildContainer(config, db).seed();
await db.end();
console.log('Seed complete');
