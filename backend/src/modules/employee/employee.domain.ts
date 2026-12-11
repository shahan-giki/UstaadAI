import type { Readiness } from '../auth/user.repository';

/**
 * Human-in-the-loop rule: the AI may only *suggest*. It can move an employee to
 * 'suggested_ready' (or back to 'in_training'), but never to 'ready' or 'needs_more_training'.
 * Those two final states are set only by the owner.
 */
export function readinessAfterAiSuggestion(current: Readiness, suggestion: 'suggested_ready' | 'needs_more_training'): Readiness {
  if (current === 'ready' || current === 'needs_more_training') return current; // owner already decided; AI doesn't override
  return suggestion === 'suggested_ready' ? 'suggested_ready' : 'in_training';
}

export type OwnerDecision = 'ready' | 'needs_more_training';

export function readinessAfterOwnerDecision(decision: OwnerDecision): Readiness {
  return decision;
}
