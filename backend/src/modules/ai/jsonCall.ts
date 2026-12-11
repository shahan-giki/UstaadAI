import type { z } from 'zod';
import { AiOutputError } from '../../shared/errors';
import { logger } from '../../shared/logger';
import type { ChatRequest, LlmProvider } from './llm';
import { jsonRepairPrompt } from './prompts/common';

/** Pull the first JSON object out of a model reply (handles ```json fences and chatter around it). */
export function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1] : text;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end <= start) throw new Error('No JSON object found');
  return JSON.parse(candidate.slice(start, end + 1));
}

/**
 * Every AI output is validated with Zod. On failure we retry once, telling the model
 * exactly what was wrong ("fix your JSON"); if that also fails the caller gets a friendly error.
 */
export async function callJson<S extends z.ZodType>(llm: LlmProvider, req: ChatRequest, schema: S): Promise<z.infer<S>> {
  const first = await llm.chat(req);
  const firstTry = parse(first, schema);
  if (firstTry.ok) return firstTry.value;

  logger.warn('AI JSON invalid, retrying once', { task: req.task, error: firstTry.error });
  const second = await llm.chat({
    ...req,
    task: 'json_repair',
    temperature: 0,
    messages: [...req.messages, { role: 'assistant', text: first }, { role: 'user', text: jsonRepairPrompt(firstTry.error) }],
    meta: { ...req.meta, repairOf: req.task },
  });
  const secondTry = parse(second, schema);
  if (secondTry.ok) return secondTry.value;
  logger.error('AI JSON invalid after retry', { task: req.task, error: secondTry.error });
  throw new AiOutputError();
}

function parse<S extends z.ZodType>(text: string, schema: S): { ok: true; value: z.infer<S> } | { ok: false; error: string } {
  let raw: unknown;
  try {
    raw = extractJson(text);
  } catch (e) {
    return { ok: false, error: `Not valid JSON: ${(e as Error).message}` };
  }
  const r = schema.safeParse(raw);
  if (r.success) return { ok: true, value: r.data };
  return { ok: false, error: r.error.issues.map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`).join('; ') };
}
