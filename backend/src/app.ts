import express, { type Router } from 'express';
import helmet from 'helmet';
import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import fs from 'node:fs';
import path from 'node:path';
import type { Config } from './config';
import type { Db } from './shared/db';
import { errorHandler, notFoundHandler } from './shared/errors';

export interface AppDeps {
  config: Config;
  db: Db;
  /** Mounted under /api in this order. */
  routers: Router[];
}

export function createApp({ config, db, routers }: AppDeps) {
  const app = express();
  const isProd = config.NODE_ENV === 'production';

  // CloudFront → EC2 is plain HTTP; CloudFront tells us the viewer used HTTPS via this header.
  app.set('trust proxy', 1); // exactly one proxy hop: CloudFront (or the Vite dev proxy)
  app.use((req, _res, next) => {
    const cfProto = req.headers['cloudfront-forwarded-proto'];
    if (typeof cfProto === 'string') req.headers['x-forwarded-proto'] = cfProto;
    next();
  });

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com'],
          imgSrc: ["'self'", 'data:', 'blob:'],
          mediaSrc: ["'self'", 'blob:', 'https://*.amazonaws.com'],
          connectSrc: ["'self'"],
        },
      },
    }),
  );
  app.use(express.json({ limit: '1mb' }));

  const PgStore = connectPgSimple(session);
  app.use(
    session({
      name: 'sp.sid',
      store: new PgStore({ pool: db, tableName: 'session', createTableIfMissing: false }),
      secret: config.SESSION_SECRET,
      resave: false,
      saveUninitialized: false,
      proxy: true,
      cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: config.COOKIE_SECURE ?? isProd,
        maxAge: 1000 * 60 * 60 * 24 * 7,
      },
    }),
  );

  app.get('/api/health', async (_req, res) => {
    await db.query('SELECT 1');
    res.json({ ok: true, service: 'skillpilot', time: new Date().toISOString() });
  });

  for (const r of routers) app.use('/api', r);
  app.use('/api', notFoundHandler);

  // Optional: serve the built React app from the same origin (single container / cut-list fallback).
  if (config.FRONTEND_DIST && fs.existsSync(config.FRONTEND_DIST)) {
    const dist = path.resolve(config.FRONTEND_DIST);
    app.use(express.static(dist, { index: false, maxAge: '1h' }));
    app.get(/^(?!\/api\/).*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')));
  }

  app.use(errorHandler);
  return app;
}
