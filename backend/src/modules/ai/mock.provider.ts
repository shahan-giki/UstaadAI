import { AppError } from '../../shared/errors';
import { EMBEDDING_DIMS, type AiTask, type ChatRequest, type LlmProvider } from './llm';
import { mockResponders } from './mock.responses';

/**
 * Offline stand-in for Bedrock (AI_PROVIDER=mock): no network, no tokens, deterministic.
 * - embed(): hashed bag-of-words + word trigrams, L2-normalized → lexical similarity that still works with pgvector cosine.
 * - chat(): rule-based responders per task that read the structured `meta` the services pass in.
 * Good enough to build/demo the UI end to end; real quality comes from Bedrock.
 */
export class MockProvider implements LlmProvider {
  readonly name = 'mock';

  async chat(req: ChatRequest): Promise<string> {
    const task: AiTask = req.task === 'json_repair' ? ((req.meta?.repairOf as AiTask) ?? 'json_repair') : req.task;
    const responder = mockResponders[task];
    if (!responder) throw new AppError(501, 'mock_unsupported', `Mock AI cannot do task ${task}`);
    // Small delay so loading states are visible in the UI, like a real model.
    await new Promise((r) => setTimeout(r, 250));
    return JSON.stringify(responder(req));
  }

  async embed(text: string): Promise<number[]> {
    return hashEmbed(text);
  }
}

const STOP = new Set(['the', 'a', 'an', 'and', 'or', 'to', 'of', 'in', 'on', 'is', 'are', 'ka', 'ki', 'ke', 'ko', 'se', 'hai', 'hain', 'aur', 'par', 'mein', 'na', 'ya', 'with', 'for', 'be', 'it', 'this', 'that']);

/** Light stemming so "refunds"/"refund", "days"/"day" match. */
function stem(w: string) {
  return w.length > 4 && w.endsWith('s') ? w.slice(0, -1) : w;
}

function fnv1a(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function hashEmbed(text: string): number[] {
  const v = new Array<number>(EMBEDDING_DIMS).fill(0);
  // Binary presence (each distinct word once) so a word repeated 10× doesn't drown the rest.
  const words = new Set(text
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w && !STOP.has(w))
    .map(stem));
  for (const w of words) {
    const h = fnv1a(w);
    v[h % EMBEDDING_DIMS] += 1;
    // character trigrams give partial credit for spelling variants (Roman Urdu is spelled many ways)
    for (let i = 0; i + 3 <= w.length; i++) v[fnv1a(`#${w.slice(i, i + 3)}`) % EMBEDDING_DIMS] += 0.25;
  }
  const norm = Math.sqrt(v.reduce((s, x) => s + x * x, 0)) || 1;
  return v.map((x) => x / norm);
}
