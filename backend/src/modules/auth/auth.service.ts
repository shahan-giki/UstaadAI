import bcrypt from 'bcryptjs';
import { unauthorized } from '../../shared/errors';
import type { PublicUser, UserRepository } from './user.repository';

export class AuthService {
  constructor(private users: UserRepository) {}

  async loginWithPin(pin: string): Promise<PublicUser> {
    const user = await this.users.findEmployeeByPin(pin);
    if (!user) throw unauthorized('That PIN is not recognised');
    return user;
  }

  async login(email: string, password: string): Promise<PublicUser> {
    const user = await this.users.findByEmail(email);
    // Compare even when the user is missing so response time doesn't reveal which emails exist.
    const ok = await bcrypt.compare(password, user?.password_hash ?? '$2a$10$invalidinvalidinvalidinvalidinvalidinvalidinvalidinva');
    if (!user || !ok) throw unauthorized('Email or password is wrong');
    const { password_hash: _ignored, ...pub } = user;
    return pub;
  }

  me(userId: string) {
    return this.users.findById(userId);
  }

  static hash(password: string) {
    return bcrypt.hash(password, 10);
  }
}
