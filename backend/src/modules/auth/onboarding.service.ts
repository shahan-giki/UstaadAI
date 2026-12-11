import { z } from 'zod';
import { badRequest, conflict } from '../../shared/errors';
import type { FileStorage } from '../../shared/storage';
import { AuthService } from './auth.service';
import type { PublicUser, UserRepository } from './user.repository';
import { INDUSTRIES, type BusinessRepository } from '../business/business.repository';
import type { EmployeeService } from '../employee/employee.service';
import type { PolicyService } from '../policy/policy.service';
import { storeImage } from '../media/store';

const Staff = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.email(),
  password: z.string().min(6).max(100),
  jobTitle: z.string().trim().min(2).max(80),
  preferredLanguage: z.enum(['ur', 'roman_ur', 'en']),
});

export const RegisterPayload = z.object({
  businessName: z.string().trim().min(2).max(120),
  industry: z.enum(INDUSTRIES),
  city: z.string().trim().min(2).max(80),
  ownerName: z.string().trim().min(2).max(80),
  email: z.email(),
  password: z.string().min(8).max(100),
  phone: z.string().trim().min(7).max(20),
  policyTitle: z.string().trim().min(2).max(120).optional(),
  policyText: z.string().trim().max(60_000).optional(),
  staff: z.array(Staff).max(8).default([]),
});

export type RegisterInput = z.infer<typeof RegisterPayload>;

type Upload = { buffer: Buffer; mimetype: string; size: number; originalname: string };

/** Creates the shop, the owner, the first rules, and the first staff in one call. */
export class OnboardingService {
  constructor(
    private businesses: BusinessRepository,
    private users: UserRepository,
    private employees: EmployeeService,
    private policies: PolicyService,
    private storage: FileStorage,
  ) {}

  async register(input: RegisterInput, files: { policyFile?: Upload }): Promise<{ user: PublicUser; staff: PublicUser[] }> {
    const text = input.policyText?.trim() ?? '';
    if (!files.policyFile && text.length < 20) throw badRequest('Add your shop rules, or upload a PDF or text file');
    if (await this.users.findByEmail(input.email)) throw conflict('That email is already used');
    const emails = new Set([input.email.toLowerCase()]);
    for (const member of input.staff) {
      const key = member.email.toLowerCase();
      if (emails.has(key)) throw conflict('Each person needs their own email');
      emails.add(key);
      if (await this.users.findByEmail(member.email)) throw conflict(`${member.email} is already used`);
    }

    const business = await this.businesses.create({ name: input.businessName, industry: input.industry, city: input.city, isSample: false });
    const user = await this.users.create({
      businessId: business.id,
      name: input.ownerName,
      email: input.email,
      passwordHash: await AuthService.hash(input.password),
      role: 'owner',
      preferredLanguage: 'en',
      jobTitle: 'Owner',
      phone: input.phone,
      isSample: false,
    });

    if (files.policyFile) {
      await this.policies.addUpload(business.id, input.policyTitle || files.policyFile.originalname || 'Shop rules', files.policyFile);
    } else {
      await this.policies.addTyped(business.id, input.policyTitle || 'Shop rules', text, false);
    }

    const staff: PublicUser[] = [];
    for (const member of input.staff) {
      staff.push(await this.employees.create(business.id, member));
    }
    return { user, staff };
  }

  async saveLogo(businessId: string, file: Upload) {
    const key = await storeImage(this.storage, `logos/${businessId}`, file);
    return this.businesses.setLogo(businessId, key);
  }

  async savePhoto(userId: string, file: Upload) {
    const key = await storeImage(this.storage, `photos/${userId}`, file);
    await this.users.setPhoto(userId, key);
    return this.users.findById(userId);
  }
}
