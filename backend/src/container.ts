import { Router } from 'express';
import type { Config } from './config';
import type { Db } from './shared/db';
import { EventBus } from './shared/eventBus';

/**
 * Composition root: the only place that knows concrete classes.
 * Order: repositories → providers (adapters) → services → routes.
 */
export function buildContainer(config: Config, db: Db) {
  const events = new EventBus();

  const publicRouter = Router();
  publicRouter.get('/config', (_req, res) => {
    res.json({ aiProvider: config.AI_PROVIDER, voiceProvider: config.VOICE_PROVIDER });
  });

  return {
    events,
    routers: [publicRouter],
    seed: async () => {},
  };
}
