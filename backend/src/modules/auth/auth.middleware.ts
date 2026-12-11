import type { Request, RequestHandler } from 'express';
import { forbidden, unauthorized } from '../../shared/errors';
import type { Role } from './user.repository';

declare module 'express-session' {
  interface SessionData {
    userId: string;
    businessId: string;
    role: Role;
  }
}

export interface AuthContext {
  userId: string;
  businessId: string;
  role: Role;
}

/** Reads the logged-in user from the session. Every query is scoped by this businessId. */
export function auth(req: Request): AuthContext {
  const s = req.session;
  if (!s?.userId || !s.businessId || !s.role) throw unauthorized();
  return { userId: s.userId, businessId: s.businessId, role: s.role };
}

const requireRole =
  (role?: Role): RequestHandler =>
  (req, _res, next) => {
    const a = auth(req);
    if (role && a.role !== role) throw forbidden(`Only ${role}s can do this`);
    next();
  };

export const requireAuth = requireRole();
export const requireOwner = requireRole('owner');
export const requireEmployee = requireRole('employee');
