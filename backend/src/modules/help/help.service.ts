import type { LlmProvider } from '../ai/llm';
import { callJson } from '../ai/jsonCall';
import { helpSystem, helpUser, type HelpPromptInput } from '../ai/prompts/help';
import type { PolicyService } from '../policy/policy.service';
import { HelpReplySchema, LookupSchema, type HelpReply, type PolicyLookup } from './help.schema';

export class HelpService {
  constructor(
    private policies: PolicyService,
    private llm: LlmProvider,
  ) {}

  /**
   * Answer a question about the shop policy or how to use the app.
   * This does not approve scenarios and does not change anyone's readiness.
   */
  async answer(input: { businessId: string; businessName: string; language: 'ur' | 'roman_ur'; message: string; history: HelpPromptInput['history'] }): Promise<HelpReply> {
    const chunks = await this.policies.search(input.businessId, input.message, 3);
    return this.ask(input, chunks);
  }

  /** A floor question. The answer quotes the shop rules, or says the rules do not cover it. */
  async lookup(input: { businessId: string; businessName: string; language: 'ur' | 'roman_ur' | 'en'; message: string }): Promise<PolicyLookup> {
    const chunks = await this.policies.search(input.businessId, input.message, 3);
    if (!chunks.length) {
      return { found: false, display_text: 'The shop rules do not cover that.', speak_text: 'The shop rules do not cover that.', citations: [] };
    }
    const reply = await callJson(
      this.llm,
      {
        task: 'policy_lookup',
        system: `Answer only from the shop rules of ${input.businessName}. If the rules do not cover the question, set found to false. citations must be exact sentences from the rules.`,
        messages: [{ role: 'user', text: input.message }],
        temperature: 0,
        maxTokens: 500,
        tier: 'fast',
        meta: { language: input.language, question: input.message, policyChunks: chunks.map((c) => c.content) },
      },
      LookupSchema,
    );
    if (!reply.found) return reply;
    const kept = reply.citations.filter((quote) => chunks.some((c) => c.content.includes(quote.slice(0, 40))));
    if (!kept.length) return { found: false, display_text: 'The shop rules do not cover that.', speak_text: 'The shop rules do not cover that.', citations: [] };
    return { ...reply, citations: kept };
  }

  private ask(input: { language: 'ur' | 'roman_ur'; message: string; history: HelpPromptInput['history']; businessName: string }, chunks: { content: string }[]) {
    const prompt: HelpPromptInput = { language: input.language, businessName: input.businessName, policyChunks: chunks, history: input.history, message: input.message };
    return callJson(
      this.llm,
      {
        task: 'help_chat',
        system: helpSystem(prompt),
        messages: [{ role: 'user', text: helpUser(prompt) }],
        temperature: 0.2,
        maxTokens: 500,
        tier: 'fast',
        meta: { language: input.language, question: input.message, policyChunks: chunks.map((c) => c.content) },
      },
      HelpReplySchema,
    );
  }
}
