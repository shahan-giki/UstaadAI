import { unauthorized } from '../../shared/errors';
import type { BusinessRepository } from '../business/business.repository';
import { asciiPin } from './auth.service';
import type { PublicUser, UserRepository } from './user.repository';

/**
 * Staff sign in with the shop code (or the owner's phone) and a private PIN.
 * The same four digits at another shop do not open this one.
 */
export class StaffSignIn {
  constructor(
    private users: UserRepository,
    private businesses: BusinessRepository,
  ) {}

  async signIn(shop: string, rawPin: string): Promise<PublicUser> {
    const pin = asciiPin(rawPin);
    const business = pin ? await this.businesses.findByShopKey(shop) : null;
    const user = business && pin ? await this.users.findEmployeeInShop(business.id, pin) : null;
    if (!user) throw unauthorized('That shop or PIN is not recognised');
    return user;
  }
}
