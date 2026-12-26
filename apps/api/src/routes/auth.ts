import { eq } from 'drizzle-orm';
import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/client.js';
import { users } from '../db/schema.js';
import { authMw, signToken, toAuthUser, verifyPassword } from '../lib/auth.js';
import { getInstitute, publicUser, serializeInstitute } from '../lib/helpers.js';

export const authRouter = Router();

const loginSchema = z.object({
  email: z.string().email('بريد إلكتروني غير صالح'),
  password: z.string().min(1, 'كلمة المرور مطلوبة'),
});

async function sessionPayload(user: typeof users.$inferSelect) {
  return {
    token: signToken(toAuthUser(user)),
    user: publicUser(user),
    institute: serializeInstitute(await getInstitute()),
  };
}

authRouter.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'بيانات غير صحيحة' });
  const { email, password } = parsed.data;

  const user = (await db.select().from(users).where(eq(users.email, email.toLowerCase())).limit(1))[0];
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return res.status(401).json({ error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة' });
  }
  if (user.status !== 'active') return res.status(403).json({ error: 'الحساب موقوف' });

  return res.json(await sessionPayload(user));
});

authRouter.get('/me', authMw, async (req, res) => {
  const user = (await db.select().from(users).where(eq(users.id, req.user!.id)).limit(1))[0];
  if (!user) return res.status(404).json({ error: 'المستخدم غير موجود' });
  const institute = serializeInstitute(await getInstitute());
  res.json({ user: publicUser(user), institute });
});
