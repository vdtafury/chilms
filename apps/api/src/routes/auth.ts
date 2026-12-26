import { and, eq } from 'drizzle-orm';
import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/client.js';
import { institutions, users } from '../db/schema.js';
import { authMw, getInstitution, signToken, toAuthUser, verifyPassword } from '../lib/auth.js';
import { publicUser } from '../lib/helpers.js';

export const authRouter = Router();

const loginSchema = z.object({
  email: z.string().email('بريد إلكتروني غير صالح'),
  password: z.string().min(1, 'كلمة المرور مطلوبة'),
  institutionSlug: z.string().optional(),
});

authRouter.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'بيانات غير صحيحة' });
  const { email, password, institutionSlug } = parsed.data;

  let user: typeof users.$inferSelect | undefined;
  if (institutionSlug) {
    const inst = (await db.select().from(institutions).where(eq(institutions.slug, institutionSlug)).limit(1))[0];
    if (!inst) return res.status(404).json({ error: 'المؤسسة غير موجودة' });
    if (inst.status === 'suspended') return res.status(403).json({ error: 'هذه المؤسسة موقوفة حالياً، تواصل مع إدارة المنصة' });
    user = (await db
      .select()
      .from(users)
      .where(and(eq(users.email, email.toLowerCase()), eq(users.institutionId, inst.id))).limit(1))[0];
  } else {
    // platform-level accounts (super admin)
    user = (await db
      .select()
      .from(users)
      .where(and(eq(users.email, email.toLowerCase()), eq(users.role, 'PLATFORM_SUPER_ADMIN'))).limit(1))[0];
  }

  if (!user || !verifyPassword(password, user.passwordHash)) {
    return res.status(401).json({ error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة' });
  }
  if (user.status !== 'active') return res.status(403).json({ error: 'الحساب موقوف' });

  const authUser = toAuthUser(user);
  return res.json({ token: signToken(authUser), user: publicUser(user), institution: await getInstitution(user.institutionId) });
});

authRouter.get('/me', authMw, async (req, res) => {
  const user = (await db.select().from(users).where(eq(users.id, req.user!.id)).limit(1))[0];
  if (!user) return res.status(404).json({ error: 'المستخدم غير موجود' });
  res.json({ user: publicUser(user), institution: await getInstitution(user.institutionId) });
});
