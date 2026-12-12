import bcrypt from 'bcryptjs';
import { unauthorized } from '../../shared/errors';
import type { PublicUser, UserRepository } from './user.repository';

const URDU_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

/** The four shop digits, whether typed in English, Urdu, or with spaces. */
export function asciiPin(raw: string): string | null {
  const pin = [...raw]
    .map((ch) => {
      const urdu = URDU_DIGITS.indexOf(ch);
      if (urdu >= 0) return String(urdu);
      const arabic = ARABIC_DIGITS.indexOf(ch);
      if (arabic >= 0) return String(arabic);
      return ch;
    })
    .join('')
    .replace(/\D/g, '');
  return /^\d{4}$/.test(pin) ? pin : null;
}

export class AuthService {
  constructor(private users: UserRepository) {}

  async loginWithPin(raw: string): Promise<PublicUser> {
    const pin = asciiPin(raw);
    if (!pin) throw unauthorized('That PIN is not recognised');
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
