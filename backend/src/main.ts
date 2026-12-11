import { loadConfig } from './config';
import { createDb } from './shared/db';
import { runMigrations } from './shared/migrations';
import { logger } from './shared/logger';
import { buildContainer } from './container';
import { createApp } from './app';

/** Process entry point: config → DB → migrations → composition root → HTTP server. */
async function main() {
  const config = loadConfig();
  logger.setLevel(config.LOG_LEVEL);
  const db = await createDb(config.DATABASE_URL);
  if (config.RUN_MIGRATIONS) await runMigrations(db);

  const container = buildContainer(config, db);
  const justSeeded = config.SEED_ON_START ? await container.seed() : false;
  await container.ensureEmbeddings(justSeeded);

  const app = createApp({ config, db, routers: container.routers });
  const server = app.listen(config.PORT, () =>
    logger.info('SkillPilot API listening', { port: config.PORT, ai: config.AI_PROVIDER, voice: config.VOICE_PROVIDER, storage: config.STORAGE }),
  );

  const shutdown = () => {
    logger.info('Shutting down');
    server.close(() => db.end().finally(() => process.exit(0)));
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

main().catch((err) => {
  logger.error('Fatal start-up error', { err: String(err?.stack || err) });
  process.exit(1);
});
