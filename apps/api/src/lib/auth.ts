import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { db } from '../db/client.js';
import { users } from '../db/schema.js';

export type Role =
  | 'INSTITUTION_ADMIN'
  | 'ACADEMIC_MANAGER'
  | 'TEACHER'
  | 'TEACHING_ASSISTANT'
  | 'STUDENT'
  | 'PARENT';

export interface AuthUser {
  id: number;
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
    }
  }
}

const JWT_SECRET = process.env.JWT_SECRET || 'chilms-dev-secret-change-in-production';

export const hashPassword = (plain: string) => bcrypt.hashSync(plain, 10);
export const verifyPassword = (plain: string, hash: string) => bcrypt.compareSync(plain, hash);

export function signToken(user: AuthUser) {
  return jwt.sign({ sub: user.id, role: user.role, email: user.email }, JWT_SECRET, {
    expiresIn: '7d',
  });
}

type UserRow = typeof users.$inferSelect;
export const toAuthUser = (u: UserRow): AuthUser => ({
  id: u.id,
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
    const payload = jwt.verify(token, JWT_SECRET) as unknown as { sub: number };
    const row = (await db.select().from(users).where(eq(users.id, payload.sub)).limit(1))[0];
    if (!row || row.status !== 'active') return res.status(401).json({ error: 'انتهت الجلسة أو تم إيقاف الحساب' });
    req.user = toAuthUser(row);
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

export const isAdmin = (req: Request) => req.user?.role === 'INSTITUTION_ADMIN';
export const isManager = (req: Request) =>
  req.user?.role === 'INSTITUTION_ADMIN' || req.user?.role === 'ACADEMIC_MANAGER';
export const isStaff = (req: Request) =>
  ['INSTITUTION_ADMIN', 'ACADEMIC_MANAGER', 'TEACHER', 'TEACHING_ASSISTANT'].includes(req.user?.role || '');
