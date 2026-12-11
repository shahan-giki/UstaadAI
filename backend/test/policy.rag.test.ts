import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { createDb, type Db } from '../src/shared/db';
import { runMigrations } from '../src/shared/migrations';
import { MockProvider } from '../src/modules/ai/mock.provider';
import { PolicyRepository } from '../src/modules/policy/policy.repository';
import { PolicyService } from '../src/modules/policy/policy.service';
import { chunkPolicy } from '../src/modules/policy/policy.chunker';
import { LocalStorage } from '../src/shared/storage';
import { SAMPLE_POLICY_TEXT } from '../src/seed/data';
import { callJson } from '../src/modules/ai/jsonCall';
import type { ChatRequest, LlmProvider } from '../src/modules/ai/llm';

let db: Db;
let service: PolicyService;
let businessId: string;

beforeAll(async () => {
  db = await createDb('pglite://memory');
  await runMigrations(db);
  businessId = (await db.query(`INSERT INTO businesses (name, industry) VALUES ('Test Shop (Sample)', 'retail_clothing') RETURNING id`)).rows[0].id;
  service = new PolicyService(new PolicyRepository(db), new MockProvider(), new LocalStorage('./.data/test-files'));
  await service.addTyped(businessId, 'Shop rules', SAMPLE_POLICY_TEXT, true);
});

afterAll(async () => {
  await db.end();
});

describe('policy chunking', () => {
  it('keeps each numbered section as its own chunk', () => {
    const chunks = chunkPolicy(SAMPLE_POLICY_TEXT);
    expect(chunks.length).toBeGreaterThanOrEqual(6);
    expect(chunks.some((c) => c.includes('RETURNS AND EXCHANGE') && c.includes('cash refunds'))).toBe(true);
  });

  it('splits very long sections with overlap', () => {
    const long = Array.from({ length: 300 }, (_, i) => `Rule number ${i} says be polite.`).join(' ');
    const chunks = chunkPolicy(long, { maxTokens: 100, overlapTokens: 10 });
    expect(chunks.length).toBeGreaterThan(5);
    expect(chunks.every((c) => c.length <= 100 * 4 + 60)).toBe(true);
  });
});

describe('RAG retrieval', () => {
  it('returns the returns-policy chunk for "refund after 10 days"', async () => {
    const hits = await service.search(businessId, 'customer wants refund after 10 days', 3);
    expect(hits[0].content).toContain('RETURNS AND EXCHANGE');
  });

  it('returns the discount chunk for a discount question', async () => {
    const hits = await service.search(businessId, 'kitna discount de sakta hoon owner approval', 3);
    expect(hits[0].content).toContain('DISCOUNTS');
  });

  it('re-embeds the same policy with the current adapter', async () => {
    const before = await db.query<{ n: number }>('SELECT COUNT(*)::int AS n FROM policy_chunks WHERE business_id = $1', [businessId]);
    expect(await service.reembedAll()).toBeGreaterThanOrEqual(1);
    const after = await db.query<{ n: number }>('SELECT COUNT(*)::int AS n FROM policy_chunks WHERE business_id = $1', [businessId]);
    expect(after.rows[0].n).toBe(before.rows[0].n);
    const hits = await service.search(businessId, 'customer wants refund after 10 days', 1);
    expect(hits[0].content).toContain('RETURNS AND EXCHANGE');
  });

  it('never returns another business’s chunks', async () => {
    const other = (await db.query(`INSERT INTO businesses (name, industry) VALUES ('Other (Sample)', 'general') RETURNING id`)).rows[0].id;
    expect(await service.search(other, 'refund after 10 days', 3)).toEqual([]);
  });
});

describe('AI JSON validation', () => {
  const Schema = z.object({ score: z.number().min(0).max(100) });
  const req: ChatRequest = { task: 'evaluation', system: 's', messages: [{ role: 'user', text: 'x' }], temperature: 0, maxTokens: 10, tier: 'smart' };
  const scripted = (...replies: string[]): LlmProvider => ({ name: 'scripted', embed: async () => [], chat: async () => replies.shift() ?? '' });

  it('accepts fenced JSON', async () => {
    expect(await callJson(scripted('```json\n{"score": 70}\n```'), req, Schema)).toEqual({ score: 70 });
  });

  it('retries once with a fix-your-JSON message', async () => {
    expect(await callJson(scripted('{"score": "high"}', '{"score": 80}'), req, Schema)).toEqual({ score: 80 });
  });

  it('gives a friendly error after the retry fails', async () => {
    await expect(callJson(scripted('nope', 'still nope'), req, Schema)).rejects.toThrow(/unusable answer/);
  });
});
