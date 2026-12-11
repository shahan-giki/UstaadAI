/** Shared prompt pieces. Keep wording here so it's easy to tune. */

export const GROUNDING_RULE =
  'Only judge against these policies. If the policy does not cover something, say so; never invent a rule.';

export function policyBlock(chunks: { content: string }[]): string {
  if (!chunks.length) return '<company_policy>\n(No company policy was found for this topic.)\n</company_policy>';
  return `<company_policy>\n${chunks.map((c, i) => `[${i + 1}] ${c.content.trim()}`).join('\n\n')}\n</company_policy>`;
}

export const LANGUAGE_RULES: Record<'ur' | 'roman_ur' | 'en', string> = {
  ur: 'Urdu written in Urdu (Nastaliq/Arabic) script',
  roman_ur: 'Roman Urdu (Urdu written with English letters, the way Pakistanis text on WhatsApp)',
  en: 'simple, clear English',
};

export const JSON_ONLY = 'Reply with ONE JSON object only. No markdown, no code fences, no text before or after it.';

export function jsonRepairPrompt(error: string): string {
  return `Your last reply could not be used. Problem: ${error}\nFix your JSON: return the same content as ONE valid JSON object that matches the required format exactly. ${JSON_ONLY}`;
}
