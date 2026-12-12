export const LOGOUT_TO = '/login' as const;

export type Role = 'owner' | 'employee';

/**
 * Which floor a signed-in person is on.
 * Preview never changes the session role: the owner can step back in one click.
 */
export type Portal =
  | { kind: 'owner'; addScenarios: '/owner/scenarios' | null; preview: '/owner/preview' }
  | { kind: 'staff'; rulebook: boolean; logout: typeof LOGOUT_TO }
  | { kind: 'preview'; back: '/owner' };

export type StaffFloor = { kind: 'practice' } | { kind: 'waiting'; refresh: true; logout: typeof LOGOUT_TO };

export type ScenarioDesk = { kind: 'list' } | { kind: 'empty'; actions: readonly ['generate', 'custom'] };

export function portal(input: { role: Role; preview: boolean; scenarios: number; policies: number }): Portal {
  if (input.role === 'employee') {
    return { kind: 'staff', rulebook: input.policies > 0, logout: LOGOUT_TO };
  }
  if (input.preview) return { kind: 'preview', back: '/owner' };
  return {
    kind: 'owner',
    addScenarios: input.scenarios === 0 ? '/owner/scenarios' : null,
    preview: '/owner/preview',
  };
}

export function staffFloor(published: number): StaffFloor {
  if (published === 0) return { kind: 'waiting', refresh: true, logout: LOGOUT_TO };
  return { kind: 'practice' };
}

export function scenarioDesk(total: number): ScenarioDesk {
  if (total === 0) return { kind: 'empty', actions: ['generate', 'custom'] };
  return { kind: 'list' };
}
