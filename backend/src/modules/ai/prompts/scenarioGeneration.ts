import { GROUNDING_RULE, JSON_ONLY, policyBlock } from './common';

export interface ScenarioGenInput {
  businessName: string;
  industry: string;
  city: string | null;
  policyChunks: { content: string }[];
  types: { type: string; label: string; personaHint: string }[];
  incident?: string;
}

/** Stable part (cached): role, rules, output contract, company policy. */
export function scenarioGenerationSystem(i: ScenarioGenInput): string {
  return `You design realistic workplace training scenarios for new staff of a small Pakistani business.
Business: ${i.businessName} (${i.industry.replace('_', ' ')}${i.city ? `, ${i.city}` : ''}).

${policyBlock(i.policyChunks)}

Rules:
- ${GROUNDING_RULE}
- Every scenario must test at least one rule that is written in <company_policy>. "expected_behaviour" lists what a good employee does, grounded in that policy.
- "policy_quotes" must be copied word-for-word from <company_policy> (exact sentences). Never paraphrase or invent a quote.
- "situation_ur" is shown to the employee before the role-play: 1–3 sentences in Urdu script describing the situation (who walks in, what they want). For english_conversation scenarios write it in simple English.
- "situation_roman" is the same situation in Roman Urdu (Urdu written with English letters, the way people text on WhatsApp). For english_conversation scenarios copy the simple English into situation_roman as well.
- Personas are everyday Pakistani customers (or foreign/overseas customers for english_conversation) with a realistic name, mood and goal. Vary names, moods and difficulty.
- Titles are short, plain English, e.g. "Customer wants refund after 10 days".
- Never use real people, real brands or real phone numbers.

Output format:
{"scenarios":[{"type":"<one of the requested types>","title":"…","situation_ur":"…","situation_roman":"…","persona":{"name":"…","mood":"…","goal":"…","difficulty":"easy|medium|hard"},"expected_behaviour":["…"],"policy_quotes":["exact sentence from company_policy"]}]}
${JSON_ONLY}`;
}

export function scenarioGenerationUser(i: ScenarioGenInput): string {
  const incident = i.incident ? `\n\nThis happened in the shop. Turn it into the scenario. Do not add facts that are not in these sentences:\n${i.incident}` : '';
  return `Create ${i.types.length} scenario(s), one per line below, in this order:
${i.types.map((t, n) => `${n + 1}. type="${t.type}" (${t.label}) — ${t.personaHint}`).join('\n')}${incident}`;
}
