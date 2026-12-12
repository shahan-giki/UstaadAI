import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createDb, type Db } from '../src/shared/db';
import { runMigrations } from '../src/shared/migrations';
import { AuthService } from '../src/modules/auth/auth.service';
import { UserRepository } from '../src/modules/auth/user.repository';
import { BusinessRepository } from '../src/modules/business/business.repository';
import { AppError } from '../src/shared/errors';
import { StaffSignIn } from '../src/modules/auth/staffSignIn';
import { StaffInvites } from '../src/modules/employee/staffInvite';

let db: Db;
let users: UserRepository;
let invites: StaffInvites;
let signIn: StaffSignIn;
let shopId: string;
let shopCode: string;
let otherShopId: string;
let bilalId: string;

beforeAll(async () => {
  db = await createDb('pglite://memory');
  await runMigrations(db);
  const businesses = new BusinessRepository(db);
  const shop = await businesses.create({ name: 'Noor Fabrics', industry: 'retail_clothing', city: 'Lahore', isSample: false });
  shopId = shop.id;
  shopCode = shop.code;
  otherShopId = (await businesses.create({ name: 'Other Shop', industry: 'retail_clothing', city: 'Karachi', isSample: false })).id;
  users = new UserRepository(db);
  invites = new StaffInvites(users, businesses);
  signIn = new StaffSignIn(users, businesses);
  const bilal = await users.create({
    businessId: shopId,
    name: 'Bilal',
    email: 'bilal-invite@sample.pk',
    passwordHash: await AuthService.hash('Staff@123'),
    role: 'employee',
    preferredLanguage: 'en',
    jobTitle: 'Salesman',
    isSample: false,
    pin: '2468',
  });
  bilalId = bilal.id;
});

afterAll(async () => {
  await db.end();
});

describe('staff invite', () => {
  it('keeps the PIN the owner already gave out and names the owner as the sender', async () => {
    const invite = await invites.issue(shopId, bilalId, 'http://127.0.0.1:5173', false);
    expect(invite.pin).toBe('2468');
    expect(invite.sentBy).toBe('owner');
    expect(invite.message).not.toContain('127.0.0.1');
    expect(invite.message).toContain('shop computer');
    expect(invite.message).toContain(`Shop code: ${shopCode}`);
    expect(invite.message).toContain('PIN: 2468');
    expect(invite.message).toContain('Your shop owner sent this');
    expect(invite.whatsappUrl.startsWith('https://wa.me/?text=')).toBe(true);
    expect(decodeURIComponent(invite.whatsappUrl)).toContain('2468');

    const again = await invites.issue(shopId, bilalId, 'https://shop.example', false);
    expect(again.pin).toBe('2468');
    expect(again.message).toContain('https://shop.example/login');
  });

  it('refuses another shop and a link that is not the site address', async () => {
    await expect(invites.issue(otherShopId, bilalId, 'http://127.0.0.1:5173', false)).rejects.toMatchObject({ status: 404 });
    await expect(invites.issue(shopId, bilalId, 'http://evil.example/login?next=1', false)).rejects.toBeInstanceOf(AppError);
    await expect(invites.issue(shopId, bilalId, 'javascript:alert(1)', false)).rejects.toBeInstanceOf(AppError);
  });

  it('makes a new PIN and the old one stops signing in', async () => {
    const next = await invites.issue(shopId, bilalId, 'http://127.0.0.1:5173', true);
    expect(next.pin).toMatch(/^\d{4}$/);
    expect(next.pin).not.toBe('2468');
    await expect(signIn.signIn(shopCode, '2468')).rejects.toMatchObject({ status: 401 });
    expect((await signIn.signIn(shopCode, next.pin)).id).toBe(bilalId);
  });
});
