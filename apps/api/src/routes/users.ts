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

function withLinks(u: typeof users.$inferSelect) {
  const base = publicUser(u);
  if (u.role !== 'PARENT') return base;
  const links = db.select().from(parentStudents).where(eq(parentStudents.parentId, u.id)).all();
  const students = links
    .map((l) => db.select().from(users).where(eq(users.id, l.studentId)).get())
    .filter(Boolean)
    .map((s) => publicUser(s!));
  return { ...base, linkedStudents: students };
}

usersRouter.get('/', requireRoles('PLATFORM_SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ACADEMIC_MANAGER', 'TEACHER', 'TEACHING_ASSISTANT'), (req, res) => {
  const tid = requireTenant(req, res);
  if (!tid) return;
  let rows = db.select().from(users).where(eq(users.institutionId, tid)).orderBy(desc(users.createdAt)).all();
  const role = typeof req.query.role === 'string' ? req.query.role : '';
  if (role) rows = rows.filter((r) => r.role === role);
  const q = (typeof req.query.search === 'string' ? req.query.search : '').trim().toLowerCase();
  if (q) rows = rows.filter((r) => r.fullName.toLowerCase().includes(q) || r.email.toLowerCase().includes(q) || r.code.toLowerCase().includes(q));
  // Teachers only see staff + students (never other institutions' admins lists beyond tenant anyway)
  res.json(rows.map(withLinks));
});

usersRouter.get('/students', requireRoles('PLATFORM_SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ACADEMIC_MANAGER', 'TEACHER', 'TEACHING_ASSISTANT'), (req, res) => {
  const tid = requireTenant(req, res);
  if (!tid) return;
  const rows = db
    .select()
    .from(users)
    .where(and(eq(users.institutionId, tid), eq(users.role, 'STUDENT'), eq(users.status, 'active')))
    .orderBy(users.fullName)
    .all();
  res.json(rows.map(publicUser));
});

usersRouter.post('/', requireRoles('PLATFORM_SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ACADEMIC_MANAGER'), (req, res) => {
  const tid = requireTenant(req, res);
  if (!tid) return;
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'بيانات غير صحيحة' });
  if (!canManage(req.user!.role, parsed.data.role)) return res.status(403).json({ error: 'ليس لديك صلاحية إنشاء هذا الدور' });
  const exists = db
    .select()
    .from(users)
    .where(and(eq(users.institutionId, tid), eq(users.email, parsed.data.email.toLowerCase())))
    .get();
  if (exists) return res.status(400).json({ error: 'البريد مستخدم مسبقاً في هذه المؤسسة' });
  const row = db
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
    .returning()
    .get();
  if (parsed.data.role === 'PARENT' && parsed.data.studentIds?.length) {
    for (const sid of parsed.data.studentIds) {
      db.insert(parentStudents).values({ institutionId: tid, parentId: row.id, studentId: sid }).run();
    }
  }
  res.status(201).json(withLinks(row));
});

usersRouter.patch('/:id', requireRoles('PLATFORM_SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ACADEMIC_MANAGER'), (req, res) => {
  const tid = requireTenant(req, res);
  if (!tid) return;
  const id = Number(req.params.id);
  const parsed = patchSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'بيانات غير صحيحة' });
  const existing = db.select().from(users).where(and(eq(users.id, id), eq(users.institutionId, tid))).get();
  if (!existing) return res.status(404).json({ error: 'المستخدم غير موجود' });
  if (!canManage(req.user!.role, parsed.data.role || existing.role)) {
    return res.status(403).json({ error: 'ليس لديك صلاحية تعديل هذا المستخدم' });
  }
  const { password, studentIds, ...rest } = parsed.data;
  const patch: Partial<typeof users.$inferInsert> = { ...rest, updatedAt: Date.now() };
  if (password) patch.passwordHash = hashPassword(password);
  const updated = db.update(users).set(patch).where(eq(users.id, id)).returning().get();

  if (studentIds) {
    db.delete(parentStudents).where(eq(parentStudents.parentId, id)).run();
    for (const sid of studentIds) {
      const student = db.select().from(users).where(and(eq(users.id, sid), eq(users.institutionId, tid), eq(users.role, 'STUDENT'))).get();
      if (student) db.insert(parentStudents).values({ institutionId: tid, parentId: id, studentId: sid }).run();
    }
  }
  res.json(withLinks(updated));
});

usersRouter.delete('/:id', requireRoles('PLATFORM_SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ACADEMIC_MANAGER'), (req, res) => {
  const tid = requireTenant(req, res);
  if (!tid) return;
  const id = Number(req.params.id);
  if (id === req.user!.id) return res.status(400).json({ error: 'لا يمكنك إيقاف حسابك الحالي' });
  const existing = db.select().from(users).where(and(eq(users.id, id), eq(users.institutionId, tid))).get();
  if (!existing) return res.status(404).json({ error: 'المستخدم غير موجود' });
  db.update(users).set({ status: 'inactive', updatedAt: Date.now() }).where(eq(users.id, id)).run();
  res.json({ ok: true });
});
