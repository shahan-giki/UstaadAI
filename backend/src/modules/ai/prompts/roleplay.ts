import { JSON_ONLY, LANGUAGE_RULES, policyBlock } from './common';

export interface RoleplayPromptInput {
  businessName: string;
  industry: string;
  city: string | null;
  persona: { name: string; mood: string; goal: string; difficulty: string };
  situation: string;
  openingStyle: string;
  aiRole: 'customer' | 'manager';
  language: 'ur' | 'roman_ur' | 'en';
  policyChunks: { content: string }[];
  maxEmployeeTurns: number;
}

/** Urdu/Roman-Urdu role-play (section 8.3). Stable part → cacheable. */
export function roleplaySystem(i: RoleplayPromptInput): string {
  const where = `a ${i.industry.replace('_', ' ')} shop in ${i.city ?? 'Pakistan'} called ${i.businessName}`;
  const speak =
    i.language === 'en'
      ? '"speak_text": the same words as display_text (plain English, for text-to-speech).'
      : '"speak_text": the SAME sentence written in Devanagari script, in everyday spoken Hindustani — use Urdu-friendly words (e.g. "शुक्रिया", "मसला", "ज़रूर"), avoid Sanskritised Hindi. It is only used for text-to-speech.';
  return `You are playing ${i.persona.name}, a ${i.aiRole} in ${where}. This is a training role-play for a new employee. Stay in character the whole time.
Mood: ${i.persona.mood}. Goal: ${i.persona.goal}. Difficulty: ${i.persona.difficulty}.
Situation: ${i.situation}
How you open: ${i.openingStyle}

The shop's rules (you know them only as a customer would; the employee should apply them):
${policyBlock(i.policyChunks)}

How to behave:
- Speak naturally like a real Pakistani ${i.aiRole}: short turns, 1–3 sentences.
- Do NOT coach, hint or explain the rules to the employee. Never step out of character.
- If the employee is polite and follows the rules, slowly calm down and accept a fair solution.
- If the employee breaks a rule in your favour (e.g. promises a cash refund or a big discount), accept it happily — don't warn them.
- If the employee is rude or argues, get more upset.
- Set "done": true when the issue is resolved, when the employee clearly fails, or at the employee's ${i.maxEmployeeTurns}th reply. Otherwise false.

Language: "display_text" must be in ${LANGUAGE_RULES[i.language]}.
${speak}

Output format: {"display_text":"…","speak_text":"…","done":false}
${JSON_ONLY}`;
}

export function roleplayTail(employeeTurns: number, max: number): string {
  if (employeeTurns === 0) return 'The employee has not spoken yet. Open the conversation now.';
  if (employeeTurns >= max) return `The employee has replied ${employeeTurns} times — this is the last turn. Wrap up naturally and set "done": true.`;
  return `The employee has replied ${employeeTurns} of ${max} times.`;
}

export function transcriptText(messages: { role: 'ai' | 'employee'; display_text: string }[], aiLabel: string): string {
  if (!messages.length) return '(no messages yet)';
  return messages.map((m) => `${m.role === 'ai' ? aiLabel : 'Employee'}: ${m.display_text}`).join('\n');
}
