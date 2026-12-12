import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createDb, type Db } from '../src/shared/db';
import { runMigrations } from '../src/shared/migrations';
import { AuthService } from '../src/modules/auth/auth.service';
import { StaffSignIn } from '../src/modules/auth/staffSignIn';
import { UserRepository } from '../src/modules/auth/user.repository';
import { BusinessRepository } from '../src/modules/business/business.repository';

let db: Db;
let signIn: StaffSignIn;
let bilalId: string;
let shopCode: string;

beforeAll(async () => {
  db = await createDb('pglite://memory');
  await runMigrations(db);
  const businesses = new BusinessRepository(db);
  const shop = await businesses.create({ name: 'Pin Shop', industry: 'retail_clothing', city: 'Lahore', isSample: false });
  shopCode = shop.code;
  const users = new UserRepository(db);
  signIn = new StaffSignIn(users, businesses);
  await users.create({
    businessId: shop.id,
    name: 'Owner',
    email: 'owner-pin@sample.pk',
    passwordHash: await AuthService.hash('Owner@123'),
    role: 'owner',
    preferredLanguage: 'en',
    jobTitle: 'Owner',
    phone: '0300-1234567',
    isSample: false,
  });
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
  it('signs the person in when the PIN is typed with Urdu digits or spaces and the shop code', async () => {
    expect((await signIn.signIn(shopCode, '۲۴۶۸')).id).toBe(bilalId);
    expect((await signIn.signIn(shopCode.toLowerCase(), '٢٤٦٨')).id).toBe(bilalId);
    expect((await signIn.signIn('0300 1234567', '2 4 6 8')).id).toBe(bilalId);
  });

  it('rejects a PIN that is not four digits, and the right PIN at the wrong shop', async () => {
    await expect(signIn.signIn(shopCode, '246')).rejects.toMatchObject({ status: 401 });
    await expect(signIn.signIn(shopCode, '0000')).rejects.toMatchObject({ status: 401 });
    await expect(signIn.signIn('ZZZZZZ', '2468')).rejects.toMatchObject({ status: 401 });
  });
});
