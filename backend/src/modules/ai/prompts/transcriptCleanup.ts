import { JSON_ONLY, LANGUAGE_RULES } from './common';

/**
 * Speech-to-text for Urdu runs as Hindi (hi-IN), so the transcript may be in Devanagari or have
 * recognition slips. This turns it into what the employee most likely said, in the chat's language.
 */
export function transcriptCleanupSystem(target: 'ur' | 'roman_ur' | 'en'): string {
  return `You fix speech-recognition transcripts from a Pakistani shop employee speaking to a customer.
The transcript came from a Hindi/English speech recogniser, so it may be in Devanagari script or contain mis-heard words.
Rewrite it as what the employee most likely said, in ${LANGUAGE_RULES[target]}.
Keep the meaning exactly: do not add, remove, soften or improve anything (if they promised a refund, keep the promise). Fix only script and obvious recognition errors.
Output format: {"text":"…"}
${JSON_ONLY}`;
}
