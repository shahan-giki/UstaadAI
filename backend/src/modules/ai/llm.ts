/** Adapter interface: every AI call in the app goes through this, so Bedrock and the offline mock are swappable. */

export type AiTask = 'scenario_generation' | 'roleplay_turn' | 'evaluation' | 'english_evaluation' | 'transcript_cleanup' | 'help_chat' | 'policy_lookup' | 'json_repair';

export interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

export interface ChatRequest {
  task: AiTask;
  /** Stable instructions + policy context. Put long, repeated content here: it is marked for prompt caching. */
  system: string;
  /** Per-call instructions appended after the cache point (persona, turn counter, …). */
  systemTail?: string;
  messages: ChatMessage[];
  temperature: number;
  maxTokens: number;
  /** 'fast' = cheap model for role-play turns; 'smart' = stronger model for generation/evaluation. */
  tier: 'fast' | 'smart';
  /** Structured context that the offline MockProvider uses instead of reading prompts. Bedrock ignores it. */
  meta?: Record<string, unknown>;
}

export interface LlmProvider {
  readonly name: string;
  chat(req: ChatRequest): Promise<string>;
  embed(text: string): Promise<number[]>;
}

export const EMBEDDING_DIMS = 1024;
