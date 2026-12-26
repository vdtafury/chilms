import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { db } from '../db/client.js';
import { institutions, users } from '../db/schema.js';

export type Role =
  | 'PLATFORM_SUPER_ADMIN'
  | 'INSTITUTION_ADMIN'
  | 'ACADEMIC_MANAGER'
  | 'TEACHER'
  | 'TEACHING_ASSISTANT'
  | 'STUDENT'
  | 'PARENT';

export interface AuthUser {
  id: number;
  institutionId: number | null;
  email: string;
  fullName: string;
  role: Role;
  status: string;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
      /** Tenant resolved for this request (null only for platform-level super-admin calls). */
      tenantId?: number | null;
    }
  }
}

const IS_PROD = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1';

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET?.trim();
  if (secret && secret.length >= 32) return secret;
  if (IS_PROD) {
    throw new Error('JWT_SECRET must be set (>= 32 chars) in production environments');
  }
  return secret || 'chilms-dev-secret-change-in-production';
}

export const hashPassword = (plain: string) => bcrypt.hashSync(plain, 10);
export const verifyPassword = (plain: string, hash: string) => bcrypt.compareSync(plain, hash);

export function signToken(user: AuthUser) {
  return jwt.sign(
    { sub: user.id, role: user.role, institutionId: user.institutionId, email: user.email },
    getJwtSecret(),
    { expiresIn: '7d' },
  );
}

type UserRow = typeof users.$inferSelect;
export const toAuthUser = (u: UserRow): AuthUser => ({
  id: u.id,
  institutionId: u.institutionId,
  email: u.email,
  fullName: u.fullName,
  role: u.role as Role,
  status: u.status,
});

export async function authMw(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return res.status(401).json({ error: 'غير مصرح — سجل الدخول أولاً' });
  try {
    const payload = jwt.verify(token, getJwtSecret()) as unknown as { sub: number };
    const row = (await db.select().from(users).where(eq(users.id, payload.sub)).limit(1))[0];
    if (!row || row.status !== 'active') return res.status(401).json({ error: 'انتهت الجلسة أو تم إيقاف الحساب' });
    req.user = toAuthUser(row);

    // Tenant resolution -------------------------------------------------
    if (req.user.role === 'PLATFORM_SUPER_ADMIN') {
      const picked =
        (req.headers['x-institution-id'] as string | undefined) ||
        (req.query.institutionId as string | undefined);
      const parsed = picked ? Number(picked) : NaN;
      req.tenantId = Number.isFinite(parsed) && parsed > 0 ? parsed : null;
    } else {
      req.tenantId = req.user.institutionId;
      if (!req.tenantId) return res.status(403).json({ error: 'الحساب غير مرتبط بمؤسسة' });
    }
    next();
  } catch {
    return res.status(401).json({ error: 'توكن غير صالح' });
  }
}

export function requireRoles(...roles: Role[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) return res.status(401).json({ error: 'غير مصرح' });
    if (!roles.includes(req.user.role)) return res.status(403).json({ error: 'ليس لديك صلاحية لتنفيذ هذا الإجراء' });
    next();
  };
}

/** For tenant-scoped endpoints: requires a concrete tenant (super admin must pick one). */
export function requireTenant(req: Request, res: Response): number | null {
  if (!req.tenantId) {
    res.status(400).json({ error: 'اختر مؤسسة أولاً (x-institution-id)' });
    return null;
  }
  return req.tenantId;
}

export async function getInstitution(id: number | null | undefined) {
  if (!id) return null;
  return (await db.select().from(institutions).where(eq(institutions.id, id)).limit(1))[0] || null;
}

export const isSuperAdmin = (req: Request) => req.user?.role === 'PLATFORM_SUPER_ADMIN';
export const isTenantAdmin = (req: Request) =>
  req.user?.role === 'INSTITUTION_ADMIN' || req.user?.role === 'ACADEMIC_MANAGER';
export const isStaff = (req: Request) =>
  ['PLATFORM_SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ACADEMIC_MANAGER', 'TEACHER', 'TEACHING_ASSISTANT'].includes(
    req.user?.role || '',
  );
