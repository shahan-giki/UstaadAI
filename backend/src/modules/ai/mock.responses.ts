import type { AiTask, ChatRequest } from './llm';
import { mockScenarioGeneration } from './mock/scenarios.mock';
import { mockRoleplayTurn } from './mock/roleplay.mock';
import { mockEvaluation } from './mock/evaluation.mock';
import { mockEnglishEvaluation } from './mock/english.mock';
import { mockHelp, mockLookup } from './mock/help.mock';

type Responder = (req: ChatRequest) => unknown;

/** One offline responder per AI task. Each reads the structured `meta` the calling service passes. */
export const mockResponders: Partial<Record<AiTask, Responder>> = {
  scenario_generation: mockScenarioGeneration,
  roleplay_turn: mockRoleplayTurn,
  evaluation: mockEvaluation,
  english_evaluation: mockEnglishEvaluation,
  // Offline there is no real STT: pass the transcript through unchanged.
  transcript_cleanup: (req) => ({ text: String(req.meta?.raw ?? '') }),
  help_chat: mockHelp,
  policy_lookup: mockLookup,
};
