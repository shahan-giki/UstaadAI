import type { Language, PublicUser } from '../auth/user.repository';
import { roleplaySystem, roleplayTail, transcriptText } from '../ai/prompts/roleplay';
import { TrainingWorkflow, type PromptParts, type TurnContext } from './training.workflow';

/** The AI plays a Pakistani customer in Urdu script or Roman Urdu. */
export class UrduRoleplayWorkflow extends TrainingWorkflow {
  readonly mode = 'urdu_roleplay' as const;

  chooseLanguage(employee: PublicUser): Language {
    return employee.preferred_language === 'ur' ? 'ur' : 'roman_ur';
  }

  protected buildPrompt(ctx: TurnContext): PromptParts {
    const persona = ctx.scenario.persona;
    const system = roleplaySystem({
      businessName: ctx.business.name,
      industry: ctx.business.industry,
      city: ctx.business.city,
      persona,
      situation: ctx.scenario.situation_ur,
      openingStyle: ctx.scenarioType.openingStyle,
      aiRole: ctx.scenarioType.aiRole,
      language: ctx.session.language,
      policyChunks: ctx.policyChunks,
      maxEmployeeTurns: this.maxEmployeeTurns,
    });
    const employeeTurns = ctx.messages.filter((m) => m.role === 'employee').length;
    return {
      system,
      systemTail: roleplayTail(employeeTurns, this.maxEmployeeTurns),
      user: `Conversation so far:\n${transcriptText(ctx.messages, persona.name)}\n\nReply as ${persona.name} with the JSON object.`,
    };
  }
}
