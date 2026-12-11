import type { AiTask, ChatRequest } from './llm';
import { mockScenarioGeneration } from './mock/scenarios.mock';
import { mockRoleplayTurn } from './mock/roleplay.mock';
import { mockEvaluation } from './mock/evaluation.mock';

type Responder = (req: ChatRequest) => unknown;

/** One offline responder per AI task. Each reads the structured `meta` the calling service passes. */
export const mockResponders: Partial<Record<AiTask, Responder>> = {
  scenario_generation: mockScenarioGeneration,
  roleplay_turn: mockRoleplayTurn,
  evaluation: mockEvaluation,
};
