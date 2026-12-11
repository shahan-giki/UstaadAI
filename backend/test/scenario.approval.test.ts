import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createDb, type Db } from '../src/shared/db';
import { runMigrations } from '../src/shared/migrations';
import { AuthService } from '../src/modules/auth/auth.service';
import { UserRepository } from '../src/modules/auth/user.repository';
import { BusinessRepository } from '../src/modules/business/business.repository';
import { MockProvider } from '../src/modules/ai/mock.provider';
import { PolicyRepository } from '../src/modules/policy/policy.repository';
import { PolicyService } from '../src/modules/policy/policy.service';
import { ScenarioRepository } from '../src/modules/scenario/scenario.repository';
import { ScenarioService } from '../src/modules/scenario/scenario.service';
import { TrainingService } from '../src/modules/training/training.service';
import { LocalStorage } from '../src/shared/storage';
import { SAMPLE_POLICY_TEXT } from '../src/seed/data';

let db: Db;
let scenarios: ScenarioService;
let practice: TrainingService;
let businessId: string;
let ownerId: string;

beforeAll(async () => {
  db = await createDb('pglite://memory');
  await runMigrations(db);
  const businesses = new BusinessRepository(db);
  const business = await businesses.create({ name: 'Approval Shop (Sample)', industry: 'retail_clothing', city: 'Lahore', isSample: true });
  businessId = business.id;
  const users = new UserRepository(db);
  const owner = await users.create({
    businessId,
    name: 'Owner (Sample)',
    email: 'approval-owner@sample.pk',
    passwordHash: await AuthService.hash('Owner@123'),
    role: 'owner',
    preferredLanguage: 'roman_ur',
    jobTitle: 'Owner',
    isSample: true,
  });
  ownerId = owner.id;
  const policies = new PolicyService(new PolicyRepository(db), new MockProvider(), new LocalStorage('./.data/test-files'));
  await policies.addTyped(businessId, 'Shop rules', SAMPLE_POLICY_TEXT, true);
  const scenarioRepo = new ScenarioRepository(db);
  scenarios = new ScenarioService(scenarioRepo, policies, businesses, new MockProvider());
  practice = new TrainingService(null!, scenarioRepo, null!, null!, null!, null!, { speak: async () => null }, null);
});

afterAll(async () => {
  await db.end();
});

describe('employee practice list', () => {
  it('hides a new scenario until the owner approves it', async () => {
    const [draft] = await scenarios.generate(businessId, 1, 'return_refund');
    expect(draft.status).toBe('pending_approval');
    expect((await practice.listApproved(businessId)).map((s) => s.id)).not.toContain(draft.id);

    const approved = await scenarios.setStatus(businessId, draft.id, 'approved', ownerId);
    expect(approved.status).toBe('approved');
    expect((await practice.listApproved(businessId)).map((s) => s.id)).toContain(draft.id);
  });

  it('keeps a rejected scenario off the employee list', async () => {
    const [draft] = await scenarios.generate(businessId, 1, 'discount_request');
    await scenarios.setStatus(businessId, draft.id, 'rejected', ownerId);
    expect((await practice.listApproved(businessId)).map((s) => s.id)).not.toContain(draft.id);
  });
});
