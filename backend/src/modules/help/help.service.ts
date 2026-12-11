import type { LlmProvider } from '../ai/llm';
import { callJson } from '../ai/jsonCall';
import { helpSystem, helpUser, type HelpPromptInput } from '../ai/prompts/help';
import type { PolicyService } from '../policy/policy.service';
import { HelpReplySchema, type HelpReply } from './help.schema';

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
    const prompt: HelpPromptInput = {
      language: input.language,
      businessName: input.businessName,
      policyChunks: chunks,
      history: input.history,
      message: input.message,
    };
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
