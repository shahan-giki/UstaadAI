import type { Language } from '../auth/user.repository';
import { roleplaySystem, roleplayTail, transcriptText } from '../ai/prompts/roleplay';
import { TrainingWorkflow, type PromptParts, type TurnContext } from './training.workflow';

/** Same engine, English conversation: a foreign/overseas customer, simple natural English, no corrections mid-chat. */
export class EnglishPracticeWorkflow extends TrainingWorkflow {
  readonly mode = 'english_practice' as const;
  protected temperature = 0.6;

  chooseLanguage(): Language {
    return 'en';
  }

  protected buildPrompt(ctx: TurnContext): PromptParts {
    const persona = ctx.scenario.persona;
    const system =
      roleplaySystem({
        businessName: ctx.business.name,
        industry: ctx.business.industry,
        city: ctx.business.city,
        persona,
        situation: ctx.scenario.situation_ur,
        openingStyle: ctx.scenarioType.openingStyle,
        aiRole: ctx.scenarioType.aiRole,
        language: 'en',
        policyChunks: ctx.policyChunks,
        maxEmployeeTurns: this.maxEmployeeTurns,
      }) +
      `\nThe employee is practising English (beginner to intermediate). Use clear, everyday English at a moderate pace (B1 level). Do NOT correct their grammar during the conversation — if you don't understand, politely ask them to repeat, like a real customer would.`;
    const employeeTurns = ctx.messages.filter((m) => m.role === 'employee').length;
    return {
      system,
      systemTail: roleplayTail(employeeTurns, this.maxEmployeeTurns),
      user: `Conversation so far:\n${transcriptText(ctx.messages, persona.name)}\n\nReply as ${persona.name} with the JSON object.`,
    };
  }
}
