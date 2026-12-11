import type { EvaluationStrategy } from '../../evaluation/evaluation.strategies';
import { GROUNDING_RULE, JSON_ONLY, LANGUAGE_RULES, policyBlock } from './common';

export interface EvaluationPromptInput {
  strategy: EvaluationStrategy;
  businessName: string;
  policyChunks: { content: string }[];
  feedbackLanguage: 'ur' | 'roman_ur' | 'en';
  sessionLanguage: 'ur' | 'roman_ur' | 'en';
  scenarioTitle: string;
  situation: string;
  expectedBehaviour: string[];
  personaName: string;
  transcript: string;
  inputMode: 'text' | 'voice' | 'video';
}

/** Stable part: role, rubric, rules, output contract, policy (cacheable). */
export function evaluationSystem(i: EvaluationPromptInput): string {
  const rubric = i.strategy.criteria.map((c) => `- ${c.criterion} (max ${c.max}): ${c.guidance}`).join('\n');
  const english = i.strategy.isEnglish
    ? `
Also fill "english_feedback":
{"corrections":[{"original":"exact employee words","corrected":"natural correct English","why":"short reason in Roman Urdu"}],
 "vocabulary":[{"word":"useful shop word/phrase","meaning":"meaning in Roman Urdu","example":"short English example"}],
 "fluency_note":"one note on fluency${i.inputMode === 'text' ? '' : '/pronunciation (input was spoken; the transcript may contain recognition errors — judge fluency, not spelling)'} in Roman Urdu, or null",
 "cefr_level":"A1|A2|B1|B2|C1","next_step":"one concrete next practice tip in Roman Urdu"}
Only list real mistakes the employee made (max 6), most important first.`
    : '\n"english_feedback" must be null.';

  return `You are a strict but kind trainer at ${i.businessName}. You score how a NEW EMPLOYEE handled a training role-play.
${i.strategy.focus}

${policyBlock(i.policyChunks)}

Rules:
- ${GROUNDING_RULE}
- Score ONLY the employee's lines, not the customer's.
- A "policy_violation" is something the employee said or promised that contradicts <company_policy>. "policy_quote" must be the exact sentence from <company_policy> that was broken. If nothing was broken, return [].
- If the conversation touched something the policy does not cover, mention that in an improvement instead of inventing a rule.
- "strengths" and "improvements": short, specific, actionable, written in ${LANGUAGE_RULES[i.feedbackLanguage]}. Max 4 each.
- "better_reply_example": one model reply the employee could have said at the key moment, in ${LANGUAGE_RULES[i.sessionLanguage]}.
- "readiness_suggestion": "suggested_ready" only if overall_score >= 75 AND there are no policy violations; otherwise "needs_more_training". This is only a suggestion — the owner decides.

Rubric (score every criterion, integers, 0..max; overall_score = sum of the scores):
${rubric}

Output format:
{"overall_score":0,"rubric":[{"criterion":"…","score":0,"max":0,"comment":"short comment"}],"strengths":["…"],"improvements":["…"],"better_reply_example":"…","policy_violations":[{"what":"…","policy_quote":"…"}],"readiness_suggestion":"suggested_ready|needs_more_training","english_feedback":null}${english}
${JSON_ONLY}`;
}

export function evaluationUser(i: EvaluationPromptInput): string {
  return `Scenario: ${i.scenarioTitle}
Situation: ${i.situation}
Expected behaviour (from the owner-approved scenario):
${i.expectedBehaviour.map((b) => `- ${b}`).join('\n')}
Employee answered by ${i.inputMode === 'video' ? 'video (camera plus speech-to-text; ignore spelling errors from recognition)' : i.inputMode === 'voice' ? 'voice (speech-to-text transcript; ignore spelling/script errors caused by recognition)' : 'typing'}.

Transcript (${i.personaName} is the AI ${'customer'}):
${i.transcript}

Evaluate the employee now.`;
}
