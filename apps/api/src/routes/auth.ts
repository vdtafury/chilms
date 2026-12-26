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

// Sliding-window login rate limiter (10 failed attempts / 15 min per IP+email)
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 10;
const failedAttempts = new Map<string, number[]>();

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const recent = (failedAttempts.get(key) || []).filter((ts) => now - ts < WINDOW_MS);
  if (recent.length === 0) failedAttempts.delete(key);
  else failedAttempts.set(key, recent);
  return recent.length >= MAX_ATTEMPTS;
}

function recordFailure(key: string) {
  const now = Date.now();
  const recent = (failedAttempts.get(key) || []).filter((ts) => now - ts < WINDOW_MS);
  recent.push(now);
  failedAttempts.set(key, recent);
}

async function sessionPayload(user: typeof users.$inferSelect) {
  return {
    user: publicUser(user),
    institute: serializeInstitute(await getInstitute()),
  };
}

authRouter.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'بيانات غير صحيحة' });
  }
  const email = parsed.data.email.toLowerCase();
  const ip = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.ip || 'unknown';
  const rateKey = `${ip}:${email}`;

  if (isRateLimited(rateKey)) {
    return res.status(429).json({
      error: 'محاولات دخول كثيرة غير صحيحة — يرجى الانتظار 15 دقيقة ثم المحاولة مجدداً',
    });
  }

  const user = (await db.select().from(users).where(eq(users.email, email)).limit(1))[0];
  if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
    recordFailure(rateKey);
    return res.status(401).json({ error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة' });
  }
  if (user.status !== 'active') return res.status(403).json({ error: 'الحساب موقوف' });

  failedAttempts.delete(rateKey);
  const authUser = toAuthUser(user);
  return res.json({ token: signToken(authUser), ...(await sessionPayload(user)) });
});

authRouter.get('/me', authMw, async (req, res) => {
  const user = (await db.select().from(users).where(eq(users.id, req.user!.id)).limit(1))[0];
  if (!user) return res.status(404).json({ error: 'المستخدم غير موجود' });
  res.json(await sessionPayload(user));
});
