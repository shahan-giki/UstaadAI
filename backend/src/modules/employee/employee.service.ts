import { conflict, notFound } from '../../shared/errors';
import { AuthService } from '../auth/auth.service';
import type { Language, UserRepository } from '../auth/user.repository';
import { type OwnerDecision, readinessAfterOwnerDecision } from './employee.domain';

export class EmployeeService {
  constructor(private users: UserRepository) {}

  list(businessId: string) {
    return this.users.listEmployees(businessId);
  }

  async create(businessId: string, input: { name: string; email: string; password: string; jobTitle?: string; preferredLanguage: Language; phone?: string | null }) {
    if (await this.users.findByEmail(input.email)) throw conflict('That email is already used');
    return this.users.create({
      businessId,
      name: input.name,
      email: input.email,
      passwordHash: await AuthService.hash(input.password),
      role: 'employee',
      preferredLanguage: input.preferredLanguage,
      jobTitle: input.jobTitle,
      phone: input.phone,
      isSample: false,
    });
  }

  /** Owner confirms the final readiness status. */
  async confirmReadiness(businessId: string, employeeId: string, decision: OwnerDecision) {
    const emp = await this.users.findEmployee(businessId, employeeId);
    if (!emp) throw notFound('Employee');
    await this.users.setReadiness(emp.id, readinessAfterOwnerDecision(decision));
    return this.users.findById(emp.id);
  }
}
