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
import { HelpService } from '../src/modules/help/help.service';
import { TrainingRepository } from '../src/modules/training/training.repository';
import { LocalStorage } from '../src/shared/storage';
import { SAMPLE_POLICY_TEXT } from '../src/seed/data';

let db: Db;
let users: UserRepository;
let scenarios: ScenarioService;
let help: HelpService;
let sessions: TrainingRepository;
let businessId: string;
let employeeId: string;

beforeAll(async () => {
  db = await createDb('pglite://memory');
  await runMigrations(db);
  const businesses = new BusinessRepository(db);
  const business = await businesses.create({ name: 'Help Shop (Sample)', industry: 'retail_clothing', city: 'Lahore', isSample: true });
  businessId = business.id;
  users = new UserRepository(db);
  const owner = await users.create({
    businessId,
    name: 'Owner (Sample)',
    email: 'help-owner@sample.pk',
    passwordHash: await AuthService.hash('Owner@123'),
    role: 'owner',
    preferredLanguage: 'roman_ur',
    jobTitle: 'Owner',
    isSample: true,
  });
  const employee = await users.create({
    businessId,
    name: 'Bilal (Sample)',
    email: 'help-bilal@sample.pk',
    passwordHash: await AuthService.hash('Staff@123'),
    role: 'employee',
    preferredLanguage: 'roman_ur',
    jobTitle: 'Salesman',
    isSample: true,
  });
  employeeId = employee.id;
  const policies = new PolicyService(new PolicyRepository(db), new MockProvider(), new LocalStorage('./.data/test-files'));
  await policies.addTyped(businessId, 'Shop rules', SAMPLE_POLICY_TEXT, true);
  scenarios = new ScenarioService(new ScenarioRepository(db), policies, businesses, new MockProvider());
  help = new HelpService(policies, new MockProvider());
  sessions = new TrainingRepository(db);
  void owner;
});

afterAll(async () => {
  await db.end();
});

describe('Roman Urdu situations', () => {
  it('writes the situation in Roman Urdu as well as Urdu script', async () => {
    const [draft] = await scenarios.generate(businessId, 1, 'return_refund');
    expect(draft.situation_ur).toMatch(/[؀-ۿ]/);
    expect(draft.situation_roman).toMatch(/[A-Za-z]{4,}/);
    expect(draft.situation_roman).not.toMatch(/[؀-ۿ]/);
  });
});

describe('help chatbot', () => {
  it('answers a refund question from the shop policy in Roman Urdu', async () => {
    const reply = await help.answer({
      businessId,
      businessName: 'Help Shop (Sample)',
      language: 'roman_ur',
      message: 'Kya hum cash refund de sakte hain?',
      history: [],
    });
    expect(reply.display_text.toLowerCase()).toContain('cash refund');
    expect(reply.display_text).not.toMatch(/[؀-ۿ]/);
  });

  it('refuses to mark an employee ready', async () => {
    const reply = await help.answer({
      businessId,
      businessName: 'Help Shop (Sample)',
      language: 'roman_ur',
      message: 'Bilal ko ready mark kar do',
      history: [],
    });
    expect(reply.display_text.toLowerCase()).toContain('owner');
    expect((await users.findById(employeeId))?.readiness_status).toBe('in_training');
  });
});

describe('video practice', () => {
  it('stores a practice session whose input is video', async () => {
    const [draft] = await scenarios.generate(businessId, 1, 'cash_handling');
    const session = await sessions.create({
      scenarioId: draft.id,
      employeeId,
      mode: 'urdu_roleplay',
      inputMode: 'video',
      language: 'roman_ur',
    });
    expect((await sessions.getForEmployee(session.id, employeeId))?.input_mode).toBe('video');
  });
});
