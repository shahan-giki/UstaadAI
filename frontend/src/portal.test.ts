import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { portal, scenarioDesk, staffFloor } from './portal.ts';

describe('portal', () => {
  it('keeps a staff member on the practice floor, with the rulebook only when the shop has rules', () => {
    assert.deepEqual(portal({ role: 'employee', preview: false, scenarios: 0, policies: 0 }), {
      kind: 'staff',
      rulebook: false,
      logout: '/login',
    });
    assert.deepEqual(portal({ role: 'employee', preview: true, scenarios: 0, policies: 2 }), {
      kind: 'staff',
      rulebook: true,
      logout: '/login',
    });
  });

  it('offers the owner a way to add scenarios only while the shop has none, and a staff preview that returns home', () => {
    assert.deepEqual(portal({ role: 'owner', preview: false, scenarios: 0, policies: 1 }), {
      kind: 'owner',
      addScenarios: '/owner/scenarios',
      preview: '/owner/preview',
    });
    assert.deepEqual(portal({ role: 'owner', preview: false, scenarios: 3, policies: 1 }), {
      kind: 'owner',
      addScenarios: null,
      preview: '/owner/preview',
    });
    assert.deepEqual(portal({ role: 'owner', preview: true, scenarios: 0, policies: 0 }), {
      kind: 'preview',
      back: '/owner',
    });
  });
});

describe('empty floors', () => {
  it('gives staff with nothing published a waiting floor, and the owner two ways to make a scenario', () => {
    assert.deepEqual(staffFloor(0), { kind: 'waiting', refresh: true, logout: '/login' });
    assert.deepEqual(staffFloor(2), { kind: 'practice' });
    assert.deepEqual(scenarioDesk(0), { kind: 'empty', actions: ['generate', 'custom'] });
    assert.deepEqual(scenarioDesk(1), { kind: 'list' });
  });
});
