import { logger } from './logger';

/** Every event the app emits, with its payload. Add new events here so emit/on stay type-safe. */
export interface AppEvents {
  'session.completed': { sessionId: string; employeeId: string; businessId: string };
  'session.evaluated': { sessionId: string; employeeId: string; businessId: string; overallScore: number; readinessSuggestion: 'suggested_ready' | 'needs_more_training' };
}

type Handler<K extends keyof AppEvents> = (payload: AppEvents[K]) => Promise<void> | void;

/**
 * Tiny in-process Observer. emit() awaits every listener in order, so when
 * POST /finish returns, evaluation and reporting have already run.
 */
export class EventBus {
  private handlers = new Map<keyof AppEvents, Array<(payload: never) => Promise<void> | void>>();

  on<K extends keyof AppEvents>(event: K, handler: Handler<K>): void {
    const list = this.handlers.get(event) ?? [];
    list.push(handler as (payload: never) => Promise<void> | void);
    this.handlers.set(event, list);
  }

  async emit<K extends keyof AppEvents>(event: K, payload: AppEvents[K]): Promise<void> {
    logger.debug('event', { event, ...payload });
    for (const h of (this.handlers.get(event) ?? []) as Handler<K>[]) await h(payload);
  }
}
