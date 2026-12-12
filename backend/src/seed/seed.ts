import { logger } from '../shared/logger';
import { AuthService } from '../modules/auth/auth.service';
import type { UserRepository } from '../modules/auth/user.repository';
import type { BusinessRepository } from '../modules/business/business.repository';
import { SAMPLE_BUSINESS, SAMPLE_EMPLOYEES, SAMPLE_OWNER, SAMPLE_POLICY_TEXT, SAMPLE_POLICY_TITLE, SAMPLE_SCENARIOS } from './data';

export interface SeedDeps {
  businesses: BusinessRepository;
  users: UserRepository;
  /** Stores + chunks + embeds a policy (provided by the policy module). */
  addPolicy: (businessId: string, title: string, text: string, isSample: boolean) => Promise<unknown>;
  /** Inserts an already-approved sample scenario (provided by the scenario module). */
  addApprovedScenario?: (businessId: string, ownerId: string, s: (typeof SAMPLE_SCENARIOS)[number]) => Promise<unknown>;
}

/** Idempotent: does nothing if the sample business already exists. Every row is is_sample = true. */
/** Returns true when this call inserted the sample shop. False means it was already there. */
export async function seedSampleData(d: SeedDeps): Promise<boolean> {
  if (await d.businesses.findByName(SAMPLE_BUSINESS.name)) {
    logger.debug('Sample data already present');
    return false;
  }
  logger.info('Seeding sample data (made up)');
  const biz = await d.businesses.create({ ...SAMPLE_BUSINESS, isSample: true });
  const owner = await d.users.create({
    businessId: biz.id,
    name: SAMPLE_OWNER.name,
    email: SAMPLE_OWNER.email,
    passwordHash: await AuthService.hash(SAMPLE_OWNER.password),
    role: 'owner',
    preferredLanguage: 'roman_ur',
    jobTitle: SAMPLE_OWNER.jobTitle,
    isSample: true,
  });
  for (const e of SAMPLE_EMPLOYEES) {
    await d.users.create({
      businessId: biz.id,
      name: e.name,
      email: e.email,
      passwordHash: await AuthService.hash(e.password),
      role: 'employee',
      preferredLanguage: e.preferredLanguage,
      jobTitle: e.jobTitle,
      pin: e.pin,
      isSample: true,
    });
  }
  await d.addPolicy(biz.id, SAMPLE_POLICY_TITLE, SAMPLE_POLICY_TEXT, true);
  if (d.addApprovedScenario) for (const s of SAMPLE_SCENARIOS) await d.addApprovedScenario(biz.id, owner.id, s);
  logger.info('Sample data seeded', { business: biz.name });
  return true;
}
