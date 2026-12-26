import { and, desc, eq } from 'drizzle-orm';
import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/client.js';
import { parentStudents, users } from '../db/schema.js';
import { authMw, hashPassword, requireRoles, requireTenant, type Role } from '../lib/auth.js';
import { publicUser } from '../lib/helpers.js';

export const usersRouter = Router();
usersRouter.use(authMw);

const ROLES: Role[] = [
  'INSTITUTION_ADMIN', 'ACADEMIC_MANAGER', 'TEACHER',
  'TEACHING_ASSISTANT', 'STUDENT', 'PARENT',
];

const createSchema = z.object({
  fullName: z.string().min(2, 'الاسم مطلوب'),
  email: z.string().email('بريد إلكتروني غير صالح'),
  password: z.string().min(6, 'كلمة المرور 6 أحرف على الأقل'),
  role: z.enum(['INSTITUTION_ADMIN', 'ACADEMIC_MANAGER', 'TEACHER', 'TEACHING_ASSISTANT', 'STUDENT', 'PARENT']),
  phone: z.string().default(''),
  code: z.string().default(''),
  studentIds: z.array(z.number()).optional(), // for PARENT linking
});

const patchSchema = z.object({
  fullName: z.string().min(2).optional(),
  phone: z.string().optional(),
  code: z.string().optional(),
  status: z.enum(['active', 'inactive']).optional(),
  role: z.enum(['INSTITUTION_ADMIN', 'ACADEMIC_MANAGER', 'TEACHER', 'TEACHING_ASSISTANT', 'STUDENT', 'PARENT']).optional(),
  password: z.string().min(6).optional(),
  studentIds: z.array(z.number()).optional(),
});

function canManage(reqRole: string, targetRole?: string) {
  if (reqRole === 'PLATFORM_SUPER_ADMIN') return true; // platform admin acting inside a tenant
  if (reqRole === 'INSTITUTION_ADMIN') return true;
  if (reqRole === 'ACADEMIC_MANAGER') return !targetRole || targetRole !== 'INSTITUTION_ADMIN';
  return false;
}

async function withLinks(u: typeof users.$inferSelect) {
  const base = publicUser(u);
  if (u.role !== 'PARENT') return base;
  const links = await db.select().from(parentStudents).where(eq(parentStudents.parentId, u.id));
  const students = (
    await Promise.all(links.map(async (l) => (await db.select().from(users).where(eq(users.id, l.studentId)).limit(1))[0]))
  )
    .filter(Boolean)
    .map((s) => publicUser(s!));
  return { ...base, linkedStudents: students };
}

usersRouter.get('/', requireRoles('PLATFORM_SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ACADEMIC_MANAGER', 'TEACHER', 'TEACHING_ASSISTANT'), async (req, res) => {
  const tid = requireTenant(req, res);
  if (!tid) return;
  let rows = await db.select().from(users).where(eq(users.institutionId, tid)).orderBy(desc(users.createdAt));
  const role = typeof req.query.role === 'string' ? req.query.role : '';
  if (role) rows = rows.filter((r) => r.role === role);
  const q = (typeof req.query.search === 'string' ? req.query.search : '').trim().toLowerCase();
  if (q) rows = rows.filter((r) => r.fullName.toLowerCase().includes(q) || r.email.toLowerCase().includes(q) || r.code.toLowerCase().includes(q));
  // Teachers only see staff + students (never other institutions' admins lists beyond tenant anyway)
  res.json(rows.map(withLinks));
});

usersRouter.get('/students', requireRoles('PLATFORM_SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ACADEMIC_MANAGER', 'TEACHER', 'TEACHING_ASSISTANT'), async (req, res) => {
  const tid = requireTenant(req, res);
  if (!tid) return;
  const rows = await db
    .select()
    .from(users)
    .where(and(eq(users.institutionId, tid), eq(users.role, 'STUDENT'), eq(users.status, 'active')))
    .orderBy(users.fullName);
  res.json(rows.map(publicUser));
});

usersRouter.post('/', requireRoles('PLATFORM_SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ACADEMIC_MANAGER'), async (req, res) => {
  const tid = requireTenant(req, res);
  if (!tid) return;
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'بيانات غير صحيحة' });
  if (!canManage(req.user!.role, parsed.data.role)) return res.status(403).json({ error: 'ليس لديك صلاحية إنشاء هذا الدور' });
  const exists = (await db
    .select()
    .from(users)
    .where(and(eq(users.institutionId, tid), eq(users.email, parsed.data.email.toLowerCase()))).limit(1))[0];
  if (exists) return res.status(400).json({ error: 'البريد مستخدم مسبقاً في هذه المؤسسة' });
  const row = (await db
    .insert(users)
    .values({
      institutionId: tid,
      email: parsed.data.email.toLowerCase(),
      passwordHash: hashPassword(parsed.data.password),
      fullName: parsed.data.fullName,
      role: parsed.data.role,
      phone: parsed.data.phone,
      code: parsed.data.code,
    })
    .returning())[0];
  if (parsed.data.role === 'PARENT' && parsed.data.studentIds?.length) {
    for (const sid of parsed.data.studentIds) {
      await db.insert(parentStudents).values({ institutionId: tid, parentId: row.id, studentId: sid });
    }
  }
  res.status(201).json(await withLinks(row));
});

usersRouter.patch('/:id', requireRoles('PLATFORM_SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ACADEMIC_MANAGER'), async (req, res) => {
  const tid = requireTenant(req, res);
  if (!tid) return;
  const id = Number(req.params.id);
  const parsed = patchSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'بيانات غير صحيحة' });
  const existing = (await db.select().from(users).where(and(eq(users.id, id), eq(users.institutionId, tid))).limit(1))[0];
  if (!existing) return res.status(404).json({ error: 'المستخدم غير موجود' });
  if (!canManage(req.user!.role, parsed.data.role || existing.role)) {
    return res.status(403).json({ error: 'ليس لديك صلاحية تعديل هذا المستخدم' });
  }
  const { password, studentIds, ...rest } = parsed.data;
  const patch: Partial<typeof users.$inferInsert> = { ...rest, updatedAt: Date.now() };
  if (password) patch.passwordHash = hashPassword(password);
  const updated = (await db.update(users).set(patch).where(eq(users.id, id)).returning())[0];

  if (studentIds) {
    await db.delete(parentStudents).where(eq(parentStudents.parentId, id));
    for (const sid of studentIds) {
      const student = (await db.select().from(users).where(and(eq(users.id, sid), eq(users.institutionId, tid), eq(users.role, 'STUDENT'))).limit(1))[0];
      if (student) await db.insert(parentStudents).values({ institutionId: tid, parentId: id, studentId: sid });
    }
  }
  res.json(await withLinks(updated));
});

usersRouter.delete('/:id', requireRoles('PLATFORM_SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ACADEMIC_MANAGER'), async (req, res) => {
  const tid = requireTenant(req, res);
  if (!tid) return;
  const id = Number(req.params.id);
  if (id === req.user!.id) return res.status(400).json({ error: 'لا يمكنك إيقاف حسابك الحالي' });
  const existing = (await db.select().from(users).where(and(eq(users.id, id), eq(users.institutionId, tid))).limit(1))[0];
  if (!existing) return res.status(404).json({ error: 'المستخدم غير موجود' });
  await db.update(users).set({ status: 'inactive', updatedAt: Date.now() }).where(eq(users.id, id));
  res.json({ ok: true });
});
