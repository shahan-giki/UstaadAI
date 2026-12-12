import { badRequest, notFound } from '../../shared/errors';
import type { UserRepository } from '../auth/user.repository';

/** The shop owner is the only person who may pass this on. The server does not deliver WhatsApp. */
export interface StaffInvite {
  employeeId: string;
  name: string;
  pin: string;
  sentBy: 'owner';
  message: string;
  whatsappUrl: string;
}

/**
 * One staff PIN and the message the owner sends.
 * A first ask creates the four digits. Later asks keep them, unless the owner asks for a new PIN.
 * The employee must belong to that owner's shop.
 */
export class StaffInvites {
  constructor(private users: UserRepository) {}

  issue(businessId: string, employeeId: string, origin: string, replace: boolean): Promise<StaffInvite> {
    return this.build(businessId, employeeId, origin, replace);
  }

  private async build(businessId: string, employeeId: string, origin: string, replace: boolean): Promise<StaffInvite> {
    const employee = await this.users.employeeForInvite(businessId, employeeId);
    if (!employee) throw notFound('Employee');
    const pin = !replace && employee.pin ? employee.pin : await this.users.unusedPin();
    if (pin !== employee.pin) await this.users.setPin(employee.id, pin);
    const message = inviteMessage(employee.name, pin, loginLink(origin));
    return {
      employeeId: employee.id,
      name: employee.name,
      pin,
      sentBy: 'owner',
      message,
      whatsappUrl: `https://wa.me/?text=${encodeURIComponent(message)}`,
    };
  }
}

function inviteMessage(name: string, pin: string, link: string): string {
  const host = new URL(link).hostname;
  const where =
    host === 'localhost' || host === '127.0.0.1' || host === '::1'
      ? 'On the shop computer, open SkillPilot and choose Staff PIN.'
      : `SkillPilot staff login: ${link}`;
  return `Assalam o alaikum ${name}.\n${where}\nPIN: ${pin}\nYour shop owner sent this. Do not forward it.`;
}

/** The site origin only. A path, query, or hash would let a stolen session put a different link in the message. */
export function loginLink(origin: string): string {
  let url: URL;
  try {
    url = new URL(origin);
  } catch {
    throw badRequest('The login address is not valid');
  }
  const bare = url.pathname === '/' || url.pathname === '';
  if ((url.protocol !== 'http:' && url.protocol !== 'https:') || url.username || url.password || !bare || url.search || url.hash) {
    throw badRequest('Send the site address only, not a full link');
  }
  return `${url.origin}/login`;
}
