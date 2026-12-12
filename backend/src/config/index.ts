import 'dotenv/config';
import { z } from 'zod';

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(8080),
  // postgres://… for real Postgres/RDS, pglite://<dir> (or pglite://memory) for the zero-install local DB
  DATABASE_URL: z.string().default('pglite://./.data/pglite'),
  SESSION_SECRET: z.string().min(8).default('change-me-dev-secret'),
  COOKIE_SECURE: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true')),
  AWS_REGION: z.string().default('us-east-1'),
  AI_PROVIDER: z.enum(['bedrock', 'mock']).default('mock'),
  BEDROCK_MODEL_ID: z.string().default(''),
  BEDROCK_FAST_MODEL_ID: z.string().default(''),
  BEDROCK_EMBED_MODEL_ID: z.string().default('amazon.titan-embed-text-v2:0'),
  STORAGE: z.enum(['local', 's3']).default('local'),
  S3_UPLOADS_BUCKET: z.string().default(''),
  LOCAL_STORAGE_DIR: z.string().default('./.data/files'),
  VOICE_PROVIDER: z.enum(['aws', 'browser']).default('browser'),
  POLLY_URDU_VOICE: z.string().default('Kajal'),
  POLLY_EN_VOICE: z.string().default('Joanna'),
  TRANSCRIBE_UR_LANG: z.string().default('hi-IN'),
  TRANSCRIBE_EN_LANG: z.string().default('en-US'),
  RUN_MIGRATIONS: z.enum(['true', 'false']).default('true').transform((v) => v === 'true'),
  SEED_ON_START: z.enum(['true', 'false']).default('false').transform((v) => v === 'true'),
  FRONTEND_DIST: z.string().default(''),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
});

export type Config = z.infer<typeof EnvSchema>;

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const parsed = EnvSchema.safeParse(env);
  if (!parsed.success) {
    console.error('Invalid environment configuration:', z.prettifyError(parsed.error));
    process.exit(1);
  }
  const cfg = parsed.data;
  if (cfg.NODE_ENV === 'production' && cfg.SESSION_SECRET === 'change-me-dev-secret') {
    console.error('SESSION_SECRET must be set in production');
    process.exit(1);
  }
  return cfg;
}
