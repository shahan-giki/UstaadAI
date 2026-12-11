import type { AppEvents, EventBus } from '../../shared/eventBus';
import { logger } from '../../shared/logger';
import type { UserRepository } from '../auth/user.repository';
import type { BusinessRepository } from '../business/business.repository';
import type { LlmProvider } from '../ai/llm';
import { callJson } from '../ai/jsonCall';
import { evaluationSystem, evaluationUser } from '../ai/prompts/evaluation';
import { transcriptText } from '../ai/prompts/roleplay';
import type { PolicyChunk } from '../policy/policy.repository';
import type { PolicyService } from '../policy/policy.service';
import { ScenarioFactory } from '../scenario/scenario.factory';
import type { ScenarioRepository } from '../scenario/scenario.repository';
import type { TrainingRepository } from '../training/training.repository';
import { normalizeEvaluation } from './evaluation.domain';
import type { EvaluationRepository } from './evaluation.repository';
import { EvaluationSchema } from './evaluation.schema';
import { strategyFor } from './evaluation.strategies';

export class EvaluationService {
  constructor(
    private repo: EvaluationRepository,
    private training: TrainingRepository,
    private scenarios: ScenarioRepository,
    private businesses: BusinessRepository,
    private users: UserRepository,
    private policies: PolicyService,
    private llm: LlmProvider,
    private events: EventBus,
  ) {}

  /** Observer: runs on 'session.completed'. Scores the session against the company's own policy. */
  async onSessionCompleted(e: AppEvents['session.completed']) {
    const session = await this.training.get(e.sessionId);
    const business = await this.businesses.findById(e.businessId);
    const employee = await this.users.findById(e.employeeId);
    if (!session || !business || !employee) return;
    const scenario = await this.scenarios.get(business.id, session.scenario_id);
    if (!scenario) return;
    const messages = await this.training.messages(session.id);
    const strategy = strategyFor(business.industry, session.mode);

    // RAG: policy sections for this topic + whatever the employee actually talked about.
    const employeeText = messages.filter((m) => m.role === 'employee').map((m) => m.display_text).join(' ');
    const chunks = new Map<string, PolicyChunk>();
    for (const q of [`${ScenarioFactory.create(scenario.type).retrievalQuery} ${scenario.title}`, employeeText.slice(0, 1500)])
      for (const c of await this.policies.search(business.id, q, 4)) chunks.set(c.id, c);
    const policyChunks = [...chunks.values()];

    const input = {
      strategy,
      businessName: business.name,
      policyChunks,
      feedbackLanguage: session.mode === 'english_practice' ? ('roman_ur' as const) : employee.preferred_language === 'en' ? ('roman_ur' as const) : employee.preferred_language,
      sessionLanguage: session.language,
      scenarioTitle: scenario.title,
      situation: scenario.situation_ur,
      expectedBehaviour: scenario.expected_behaviour,
      personaName: scenario.persona.name,
      transcript: transcriptText(messages, scenario.persona.name),
      inputMode: session.input_mode,
    };

    const raw = await callJson(
      this.llm,
      {
        task: strategy.isEnglish ? 'english_evaluation' : 'evaluation',
        system: evaluationSystem(input),
        messages: [{ role: 'user', text: evaluationUser(input) }],
        temperature: 0.2,
        maxTokens: 1200,
        tier: 'smart',
        meta: {
          scenarioType: scenario.type,
          criteria: strategy.criteria,
          policyChunks: policyChunks.map((c) => c.content),
          employeeMessages: messages.filter((m) => m.role === 'employee').map((m) => m.display_text),
          language: session.language,
          inputMode: session.input_mode,
        },
      },
      EvaluationSchema,
    );
    const result = normalizeEvaluation(raw, strategy, policyChunks);
    await this.repo.save(session.id, result);
    await this.training.setStatus(session.id, 'evaluated');
    logger.info('Session evaluated', { sessionId: session.id, score: result.overall_score, strategy: strategy.name, violations: result.policy_violations.length });

    await this.events.emit('session.evaluated', {
      sessionId: session.id,
      employeeId: employee.id,
      businessId: business.id,
      overallScore: result.overall_score,
      readinessSuggestion: result.readiness_suggestion,
    });
  }

  get(sessionId: string) {
    return this.repo.getBySession(sessionId);
  }
}
