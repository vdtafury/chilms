import { and, desc, eq } from 'drizzle-orm';
import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/client.js';
import { academicUnits, assignments, courses, enrollments, users } from '../db/schema.js';
import { authMw, requireRoles, requireTenant } from '../lib/auth.js';
import { publicUser } from '../lib/helpers.js';

export const coursesRouter = Router();
coursesRouter.use(authMw);

const courseSchema = z.object({
  unitId: z.number().nullable().optional(),
  teacherId: z.number().nullable().optional(),
  taId: z.number().nullable().optional(),
  code: z.string().default(''),
  titleAr: z.string().min(1, 'عنوان الكورس مطلوب'),
  titleEn: z.string().default(''),
  description: z.string().default(''),
  credits: z.number().min(0).default(3),
  semesterLabel: z.string().default(''),
  accentColor: z.string().default(''),
  capacity: z.number().int().min(0).default(0),
  status: z.enum(['active', 'archived']).default('active'),
  studentIds: z.array(z.number()).optional(),
});

async function decorate(course: typeof courses.$inferSelect, tid: number) {
  const teacher = course.teacherId ? (await db.select().from(users).where(eq(users.id, course.teacherId)).limit(1))[0] : null;
  const ta = course.taId ? (await db.select().from(users).where(eq(users.id, course.taId)).limit(1))[0] : null;
  const unit = course.unitId ? (await db.select().from(academicUnits).where(eq(academicUnits.id, course.unitId)).limit(1))[0] : null;
  const enrolled = (await db.select().from(enrollments).where(eq(enrollments.courseId, course.id))).length;
  const assignmentsCount = (await db.select().from(assignments).where(eq(assignments.courseId, course.id))).length;
  void tid;
  return {
    ...course,
    teacher: teacher ? publicUser(teacher) : null,
    ta: ta ? publicUser(ta) : null,
    unit: unit ? { id: unit.id, nameAr: unit.nameAr, kind: unit.kind, accentColor: unit.accentColor } : null,
    enrolledCount: enrolled,
    assignmentsCount,
  };
}

async function visibleCourseIds(req: import('express').Request, tid: number): Promise<number[] | null> {
  const role = req.user!.role;
  if (role === 'STUDENT') {
    return (await db
      .select()
      .from(enrollments)
      .where(and(eq(enrollments.institutionId, tid), eq(enrollments.studentId, req.user!.id)))).map((e) => e.courseId);
  }
  if (role === 'TEACHER' || role === 'TEACHING_ASSISTANT') {
    const mine = await db.select().from(courses).where(eq(courses.institutionId, tid));
    return mine.filter((c) => c.teacherId === req.user!.id || c.taId === req.user!.id).map((c) => c.id);
  }
  return null; // staff/admin: all
}

coursesRouter.get('/', async (req, res) => {
  const tid = requireTenant(req, res);
  if (!tid) return;
  let rows = await db.select().from(courses).where(eq(courses.institutionId, tid)).orderBy(desc(courses.createdAt));
  const visible = await visibleCourseIds(req, tid);
  if (visible) rows = rows.filter((c) => visible.includes(c.id));
  const q = (typeof req.query.search === 'string' ? req.query.search : '').trim().toLowerCase();
  if (q) rows = rows.filter((c) => c.titleAr.toLowerCase().includes(q) || c.code.toLowerCase().includes(q));
  res.json(await Promise.all(rows.map((c) => decorate(c, tid))));
});

coursesRouter.get('/:id', async (req, res) => {
  const tid = requireTenant(req, res);
  if (!tid) return;
  const id = Number(req.params.id);
  const course = (await db.select().from(courses).where(and(eq(courses.id, id), eq(courses.institutionId, tid))).limit(1))[0];
  if (!course) return res.status(404).json({ error: 'الكورس غير موجود' });
  const visible = await visibleCourseIds(req, tid);
  if (visible && !visible.includes(id)) return res.status(403).json({ error: 'ليس لديك صلاحية الوصول لهذا الكورس' });
  const rosterRows = await db.select().from(enrollments).where(eq(enrollments.courseId, id));
  const students = (
    await Promise.all(rosterRows.map(async (e) => (await db.select().from(users).where(eq(users.id, e.studentId)).limit(1))[0]))
  )
    .filter(Boolean)
    .map((s) => publicUser(s!));
  res.json({ ...await decorate(course, tid), students });
});

coursesRouter.post('/', requireRoles('PLATFORM_SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ACADEMIC_MANAGER', 'TEACHER'), async (req, res) => {
  const tid = requireTenant(req, res);
  if (!tid) return;
  const parsed = courseSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'بيانات غير صحيحة' });
  const { studentIds, ...data } = parsed.data;
  const teacherId = req.user!.role === 'TEACHER' ? req.user!.id : (data.teacherId ?? null);
  const row = (await db
    .insert(courses)
    .values({ ...data, teacherId, taId: data.taId ?? null, unitId: data.unitId ?? null, institutionId: tid })
    .returning())[0];
  if (studentIds?.length) {
    for (const sid of studentIds) {
      const student = (await db.select().from(users).where(and(eq(users.id, sid), eq(users.institutionId, tid), eq(users.role, 'STUDENT'))).limit(1))[0];
      if (student) await db.insert(enrollments).values({ institutionId: tid, courseId: row.id, studentId: sid });
    }
  }
  res.status(201).json(await decorate(row, tid));
});

coursesRouter.patch('/:id', requireRoles('PLATFORM_SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ACADEMIC_MANAGER', 'TEACHER', 'TEACHING_ASSISTANT'), async (req, res) => {
  const tid = requireTenant(req, res);
  if (!tid) return;
  const id = Number(req.params.id);
  const course = (await db.select().from(courses).where(and(eq(courses.id, id), eq(courses.institutionId, tid))).limit(1))[0];
  if (!course) return res.status(404).json({ error: 'الكورس غير موجود' });
  if (req.user!.role === 'TEACHER' && course.teacherId !== req.user!.id) return res.status(403).json({ error: 'ليس كورسك' });
  if (req.user!.role === 'TEACHING_ASSISTANT' && course.taId !== req.user!.id) return res.status(403).json({ error: 'ليس كورسك' });
  const parsed = courseSchema.partial().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'بيانات غير صحيحة' });
  const { studentIds: _ignore, ...data } = parsed.data;
  void _ignore;
  const updated = (await db.update(courses).set({ ...data, updatedAt: Date.now() }).where(eq(courses.id, id)).returning())[0];
  res.json(await decorate(updated, tid));
});

const enrollSchema = z.object({ studentIds: z.array(z.number()).min(1) });

coursesRouter.post(
  '/:id/enroll',
  requireRoles('PLATFORM_SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ACADEMIC_MANAGER', 'TEACHER', 'TEACHING_ASSISTANT'),
  async (req, res) => {
    const tid = requireTenant(req, res);
    if (!tid) return;
    const id = Number(req.params.id);
    const course = (await db.select().from(courses).where(and(eq(courses.id, id), eq(courses.institutionId, tid))).limit(1))[0];
    if (!course) return res.status(404).json({ error: 'الكورس غير موجود' });
    const parsed = enrollSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'اختر طالباً واحداً على الأقل' });
    let added = 0;
    for (const sid of parsed.data.studentIds) {
      const student = (await db.select().from(users).where(and(eq(users.id, sid), eq(users.institutionId, tid), eq(users.role, 'STUDENT'))).limit(1))[0];
      if (!student) continue;
      const exists = (await db.select().from(enrollments).where(and(eq(enrollments.courseId, id), eq(enrollments.studentId, sid))).limit(1))[0];
      if (!exists) {
        await db.insert(enrollments).values({ institutionId: tid, courseId: id, studentId: sid });
        added++;
      }
    }
    res.json({ ok: true, added, course: await decorate(course, tid) });
  },
);

coursesRouter.delete(
  '/:id/enroll/:studentId',
  requireRoles('PLATFORM_SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ACADEMIC_MANAGER', 'TEACHER', 'TEACHING_ASSISTANT'),
  async (req, res) => {
    const tid = requireTenant(req, res);
    if (!tid) return;
    await db.delete(enrollments)
      .where(
        and(
          eq(enrollments.courseId, Number(req.params.id)),
          eq(enrollments.studentId, Number(req.params.studentId)),
          eq(enrollments.institutionId, tid!),
        ),
      );
    res.json({ ok: true });
  },
);

export { visibleCourseIds };
