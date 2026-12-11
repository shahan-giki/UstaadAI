import { z } from 'zod';
import type { EventBus } from '../../shared/eventBus';
import { conflict } from '../../shared/errors';
import type { Language, PublicUser } from '../auth/user.repository';
import type { BusinessRow } from '../business/business.repository';
import type { LlmProvider } from '../ai/llm';
import { callJson } from '../ai/jsonCall';
import type { PolicyChunk } from '../policy/policy.repository';
import type { PolicyService } from '../policy/policy.service';
import { ScenarioFactory, type ScenarioType } from '../scenario/scenario.factory';
import type { ScenarioRow } from '../scenario/scenario.repository';
import type { InputMode, MessageRow, SessionMode, SessionRow, TrainingRepository } from './training.repository';

/** Contract for every AI role-play turn (section 8.3). */
export const RoleplayTurnSchema = z.object({
  display_text: z.string().min(1).max(1200),
  speak_text: z.string().max(1500).default(''),
  done: z.boolean().default(false),
});
export type RoleplayTurn = z.infer<typeof RoleplayTurnSchema>;

export interface WorkflowDeps {
  repo: TrainingRepository;
  policies: PolicyService;
  llm: LlmProvider;
  events: EventBus;
}

/** Everything one step needs, loaded fresh each turn (stateless server → works behind any load balancer). */
export interface TurnContext {
  session: SessionRow;
  scenario: ScenarioRow;
  scenarioType: ScenarioType;
  business: BusinessRow;
  employee: PublicUser;
  messages: MessageRow[];
  policyChunks: PolicyChunk[];
}

export interface PromptParts {
  system: string;
  systemTail: string;
  user: string;
}

/**
 * Template Method. The order of steps is fixed here:
 *   load scenario → retrieve policy context → AI turn → (employee turn → retrieve → AI turn)* → finish → evaluate (via event)
 * Subclasses override only what differs: language, prompt and retrieval query.
 */
export abstract class TrainingWorkflow {
  abstract readonly mode: SessionMode;
  readonly maxEmployeeTurns = 6;

  constructor(protected deps: WorkflowDeps) {}

  // ---- hooks for subclasses ------------------------------------------------
  /** Which language the AI speaks in this session. */
  abstract chooseLanguage(employee: PublicUser): Language;
  /** Build the prompt for the next AI turn. */
  protected abstract buildPrompt(ctx: TurnContext): PromptParts;
  /** Temperature for role-play turns (0.7 = natural variety). */
  protected temperature = 0.7;
  /** RAG query: scenario topic + the employee's latest message. */
  protected retrievalQuery(ctx: Omit<TurnContext, 'policyChunks'>): string {
    const lastEmployee = [...ctx.messages].reverse().find((m) => m.role === 'employee')?.display_text ?? '';
    return `${ctx.scenarioType.retrievalQuery} ${ctx.scenario.title} ${lastEmployee}`.trim();
  }

  // ---- fixed algorithm -----------------------------------------------------
  /** Create the session and let the AI character open the conversation. */
  async start(input: { scenario: ScenarioRow; business: BusinessRow; employee: PublicUser; inputMode: InputMode }) {
    const session = await this.deps.repo.create({
      scenarioId: input.scenario.id,
      employeeId: input.employee.id,
      mode: this.mode,
      inputMode: input.inputMode,
      language: this.chooseLanguage(input.employee),
    });
    const { message } = await this.aiTurn({ session, scenario: input.scenario, business: input.business, employee: input.employee });
    return { session, opening: message };
  }

  /** Employee replies → AI replies. Returns both messages and whether the conversation is over. */
  async handleTurn(base: { session: SessionRow; scenario: ScenarioRow; business: BusinessRow; employee: PublicUser }, text: string, transcriptRaw?: string | null) {
    if (base.session.status !== 'active') throw conflict('This practice session has already ended');
    const employeeMessage = await this.deps.repo.addMessage({ sessionId: base.session.id, role: 'employee', displayText: text, transcriptRaw });
    const { message, turn, employeeTurns } = await this.aiTurn(base);
    return { employeeMessage, aiMessage: message, aiReply: turn, done: this.shouldEnd(turn.done, employeeTurns) };
  }

  /** End rule: the AI says it's resolved/failed, or the employee has used all their turns. */
  shouldEnd(aiSaysDone: boolean, employeeTurns: number): boolean {
    return aiSaysDone || employeeTurns >= this.maxEmployeeTurns;
  }

  /** Mark completed and notify observers (evaluation runs, then reporting). */
  async finish(session: SessionRow, businessId: string) {
    if (session.status === 'evaluated') return;
    const msgs = await this.deps.repo.messages(session.id);
    if (!msgs.some((m) => m.role === 'employee')) throw conflict('Reply at least once before asking for feedback');
    await this.deps.repo.setStatus(session.id, 'completed');
    await this.deps.events.emit('session.completed', { sessionId: session.id, employeeId: session.employee_id, businessId });
  }

  // ---- shared steps --------------------------------------------------------
  private async aiTurn(base: { session: SessionRow; scenario: ScenarioRow; business: BusinessRow; employee: PublicUser }) {
    const scenarioType = ScenarioFactory.create(base.scenario.type); // 1. load scenario
    const messages = await this.deps.repo.messages(base.session.id);
    const partial = { ...base, scenarioType, messages };
    const policyChunks = await this.deps.policies.search(base.business.id, this.retrievalQuery(partial), 4); // 2. retrieve policy
    const ctx: TurnContext = { ...partial, policyChunks };
    const employeeTurns = messages.filter((m) => m.role === 'employee').length;

    const p = this.buildPrompt(ctx); // 3. AI turn
    const turn = await callJson(
      this.deps.llm,
      {
        task: 'roleplay_turn',
        system: p.system,
        systemTail: p.systemTail,
        messages: [{ role: 'user', text: p.user }],
        temperature: this.temperature,
        maxTokens: 300,
        tier: 'fast',
        meta: {
          mode: this.mode,
          scenarioType: scenarioType.type,
          persona: base.scenario.persona,
          language: base.session.language,
          employeeTurns,
          maxEmployeeTurns: this.maxEmployeeTurns,
          lastEmployeeText: [...messages].reverse().find((m) => m.role === 'employee')?.display_text ?? '',
        },
      },
      RoleplayTurnSchema,
    );
    const done = this.shouldEnd(turn.done, employeeTurns);
    const message = await this.deps.repo.addMessage({ sessionId: base.session.id, role: 'ai', displayText: turn.display_text, speakText: turn.speak_text || turn.display_text });
    return { message, turn: { ...turn, done }, employeeTurns };
  }
}
