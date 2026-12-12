import { randomBytes } from 'node:crypto';
import { conflict, notFound } from '../../shared/errors';
import { AuthService } from '../auth/auth.service';
import type { Language, UserRepository } from '../auth/user.repository';
import { type OwnerDecision, readinessAfterOwnerDecision } from './employee.domain';
import type { CoachingRepository } from './coaching.repository';

export class EmployeeService {
  constructor(
    private users: UserRepository,
    private coaching: CoachingRepository,
  ) {}

  list(businessId: string) {
    return this.users.listEmployees(businessId);
  }

  async create(businessId: string, input: { name: string; email: string; jobTitle?: string; preferredLanguage: Language; phone?: string | null }) {
    if (await this.users.findByEmail(input.email)) throw conflict('That email is already used');
    const pin = await this.users.unusedPin(businessId);
    const employee = await this.users.create({
      businessId,
      name: input.name,
      email: input.email,
      passwordHash: await AuthService.hash(randomBytes(18).toString('base64url')),
      role: 'employee',
      preferredLanguage: input.preferredLanguage,
      jobTitle: input.jobTitle,
      phone: input.phone,
      pin,
      isSample: false,
    });
    return { ...employee, pin };
  }

  async requestRetry(businessId: string, employeeId: string, scenarioId: string, note: string) {
    const emp = await this.users.findEmployee(businessId, employeeId);
    if (!emp) throw notFound('Employee');
    const ok = await this.coaching.assign(businessId, employeeId, scenarioId, note);
    if (!ok) throw notFound('Approved scenario');
    return { scenarioId, note };
  }

  openPractice(employeeId: string) {
    return this.coaching.openFor(employeeId);
  }

  /** Owner confirms the final readiness status. */
  async confirmReadiness(businessId: string, employeeId: string, decision: OwnerDecision) {
    const emp = await this.users.findEmployee(businessId, employeeId);
    if (!emp) throw notFound('Employee');
    await this.users.setReadiness(emp.id, readinessAfterOwnerDecision(decision));
    return this.users.findById(emp.id);
  }
}
