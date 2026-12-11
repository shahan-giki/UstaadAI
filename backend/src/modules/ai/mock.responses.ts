import type { AiTask, ChatRequest } from './llm';

type Responder = (req: ChatRequest) => unknown;

/** Filled in per feature: scenario generation, role-play, evaluation, English evaluation. */
export const mockResponders: Partial<Record<AiTask, Responder>> = {};
