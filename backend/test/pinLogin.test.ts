import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createDb, type Db } from '../src/shared/db';
import { runMigrations } from '../src/shared/migrations';
import { AuthService } from '../src/modules/auth/auth.service';
import { UserRepository } from '../src/modules/auth/user.repository';
import { BusinessRepository } from '../src/modules/business/business.repository';

let db: Db;
let auth: AuthService;
let bilalId: string;

beforeAll(async () => {
  db = await createDb('pglite://memory');
  await runMigrations(db);
  const businesses = new BusinessRepository(db);
  const shop = await businesses.create({ name: 'Pin Shop', industry: 'retail_clothing', city: 'Lahore', isSample: false });
  const users = new UserRepository(db);
  auth = new AuthService(users);
  const bilal = await users.create({
    businessId: shop.id,
    name: 'Bilal',
    email: 'bilal-pin@sample.pk',
    passwordHash: await AuthService.hash('Staff@123'),
    role: 'employee',
    preferredLanguage: 'ur',
    jobTitle: 'Salesman',
    isSample: false,
    pin: '2468',
  });
  bilalId = bilal.id;
});

afterAll(async () => {
  await db.end();
});

describe('staff PIN login', () => {
  it('signs the person in when the PIN is typed with Urdu digits or spaces', async () => {
    expect((await auth.loginWithPin('۲۴۶۸')).id).toBe(bilalId);
    expect((await auth.loginWithPin('٢٤٦٨')).id).toBe(bilalId);
    expect((await auth.loginWithPin('2 4 6 8')).id).toBe(bilalId);
  });

  it('rejects a PIN that is not four digits', async () => {
    await expect(auth.loginWithPin('246')).rejects.toMatchObject({ status: 401 });
    await expect(auth.loginWithPin('0000')).rejects.toMatchObject({ status: 401 });
  });
});
