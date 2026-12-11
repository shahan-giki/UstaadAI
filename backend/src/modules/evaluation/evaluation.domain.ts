import type { EvaluationStrategy } from './evaluation.strategies';
import type { EvaluationResult } from './evaluation.schema';

const words = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}%]+/gu, ' ').trim().split(' ').filter((w) => w.length > 2);

/** A quote counts as grounded if most of its words appear in one retrieved policy chunk. */
export function findGroundedQuote(quote: string, chunks: { content: string }[]): string | null {
  const q = words(quote);
  if (!q.length) return null;
  for (const c of chunks) {
    const cw = new Set(words(c.content));
    if (q.filter((w) => cw.has(w)).length / q.length >= 0.7) return quote;
  }
  return null;
}

/**
 * Don't trust the model's arithmetic or rubric shape:
 * - force the strategy's criteria and max points (match by name, else by position),
 * - clamp each score, recompute the total,
 * - keep only violations whose quote is really in the policy (otherwise show them without a quote),
 * - "suggested_ready" only with score >= 75 and no violations.
 */
export function normalizeEvaluation(r: EvaluationResult, strategy: EvaluationStrategy, chunks: { content: string }[]): EvaluationResult {
  const rubric = strategy.criteria.map((c, i) => {
    const fromModel = r.rubric.find((x) => x.criterion.toLowerCase().trim() === c.criterion.toLowerCase()) ?? r.rubric[i];
    const raw = fromModel ? (fromModel.score / (fromModel.max || c.max)) * c.max : 0;
    return { criterion: c.criterion, max: c.max, score: Math.max(0, Math.min(c.max, Math.round(raw))), comment: fromModel?.comment ?? '' };
  });
  const policy_violations = r.policy_violations.map((v) => ({ what: v.what, policy_quote: findGroundedQuote(v.policy_quote, chunks) ?? '' }));
  let overall = rubric.reduce((s, x) => s + x.score, 0);
  // Pharmacy-style hard cap: an unsafe answer can't score well overall.
  if (strategy.name === 'pharmacy' && policy_violations.length) overall = Math.min(overall, 40);
  const readiness_suggestion = overall >= 75 && policy_violations.length === 0 ? 'suggested_ready' : 'needs_more_training';
  return {
    ...r,
    rubric,
    overall_score: Math.max(0, Math.min(100, overall)),
    policy_violations,
    readiness_suggestion,
    english_feedback: strategy.isEnglish ? r.english_feedback ?? null : null,
  };
}
