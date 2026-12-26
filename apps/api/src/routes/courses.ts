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

function decorate(course: typeof courses.$inferSelect, tid: number) {
  const teacher = course.teacherId ? db.select().from(users).where(eq(users.id, course.teacherId)).get() : null;
  const ta = course.taId ? db.select().from(users).where(eq(users.id, course.taId)).get() : null;
  const unit = course.unitId ? db.select().from(academicUnits).where(eq(academicUnits.id, course.unitId)).get() : null;
  const enrolled = db.select().from(enrollments).where(eq(enrollments.courseId, course.id)).all().length;
  const assignmentsCount = db.select().from(assignments).where(eq(assignments.courseId, course.id)).all().length;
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

function visibleCourseIds(req: import('express').Request, tid: number): number[] | null {
  const role = req.user!.role;
  if (role === 'STUDENT') {
    return db
      .select()
      .from(enrollments)
      .where(and(eq(enrollments.institutionId, tid), eq(enrollments.studentId, req.user!.id)))
      .all()
      .map((e) => e.courseId);
  }
  if (role === 'TEACHER' || role === 'TEACHING_ASSISTANT') {
    const mine = db.select().from(courses).where(eq(courses.institutionId, tid)).all();
    return mine.filter((c) => c.teacherId === req.user!.id || c.taId === req.user!.id).map((c) => c.id);
  }
  return null; // staff/admin: all
}

coursesRouter.get('/', (req, res) => {
  const tid = requireTenant(req, res);
  if (!tid) return;
  let rows = db.select().from(courses).where(eq(courses.institutionId, tid)).orderBy(desc(courses.createdAt)).all();
  const visible = visibleCourseIds(req, tid);
  if (visible) rows = rows.filter((c) => visible.includes(c.id));
  const q = (typeof req.query.search === 'string' ? req.query.search : '').trim().toLowerCase();
  if (q) rows = rows.filter((c) => c.titleAr.toLowerCase().includes(q) || c.code.toLowerCase().includes(q));
  res.json(rows.map((c) => decorate(c, tid)));
});

coursesRouter.get('/:id', (req, res) => {
  const tid = requireTenant(req, res);
  if (!tid) return;
  const id = Number(req.params.id);
  const course = db.select().from(courses).where(and(eq(courses.id, id), eq(courses.institutionId, tid))).get();
  if (!course) return res.status(404).json({ error: 'الكورس غير موجود' });
  const visible = visibleCourseIds(req, tid);
  if (visible && !visible.includes(id)) return res.status(403).json({ error: 'ليس لديك صلاحية الوصول لهذا الكورس' });
  const rosterRows = db.select().from(enrollments).where(eq(enrollments.courseId, id)).all();
  const students = rosterRows
    .map((e) => db.select().from(users).where(eq(users.id, e.studentId)).get())
    .filter(Boolean)
    .map((s) => publicUser(s!));
  res.json({ ...decorate(course, tid), students });
});

coursesRouter.post('/', requireRoles('PLATFORM_SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ACADEMIC_MANAGER', 'TEACHER'), (req, res) => {
  const tid = requireTenant(req, res);
  if (!tid) return;
  const parsed = courseSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'بيانات غير صحيحة' });
  const { studentIds, ...data } = parsed.data;
  const teacherId = req.user!.role === 'TEACHER' ? req.user!.id : (data.teacherId ?? null);
  const row = db
    .insert(courses)
    .values({ ...data, teacherId, taId: data.taId ?? null, unitId: data.unitId ?? null, institutionId: tid })
    .returning()
    .get();
  if (studentIds?.length) {
    for (const sid of studentIds) {
      const student = db.select().from(users).where(and(eq(users.id, sid), eq(users.institutionId, tid), eq(users.role, 'STUDENT'))).get();
      if (student) db.insert(enrollments).values({ institutionId: tid, courseId: row.id, studentId: sid }).run();
    }
  }
  res.status(201).json(decorate(row, tid));
});

coursesRouter.patch('/:id', requireRoles('PLATFORM_SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ACADEMIC_MANAGER', 'TEACHER', 'TEACHING_ASSISTANT'), (req, res) => {
  const tid = requireTenant(req, res);
  if (!tid) return;
  const id = Number(req.params.id);
  const course = db.select().from(courses).where(and(eq(courses.id, id), eq(courses.institutionId, tid))).get();
  if (!course) return res.status(404).json({ error: 'الكورس غير موجود' });
  if (req.user!.role === 'TEACHER' && course.teacherId !== req.user!.id) return res.status(403).json({ error: 'ليس كورسك' });
  if (req.user!.role === 'TEACHING_ASSISTANT' && course.taId !== req.user!.id) return res.status(403).json({ error: 'ليس كورسك' });
  const parsed = courseSchema.partial().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'بيانات غير صحيحة' });
  const { studentIds: _ignore, ...data } = parsed.data;
  void _ignore;
  const updated = db.update(courses).set({ ...data, updatedAt: Date.now() }).where(eq(courses.id, id)).returning().get();
  res.json(decorate(updated, tid));
});

const enrollSchema = z.object({ studentIds: z.array(z.number()).min(1) });

coursesRouter.post(
  '/:id/enroll',
  requireRoles('PLATFORM_SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ACADEMIC_MANAGER', 'TEACHER', 'TEACHING_ASSISTANT'),
  (req, res) => {
    const tid = requireTenant(req, res);
    if (!tid) return;
    const id = Number(req.params.id);
    const course = db.select().from(courses).where(and(eq(courses.id, id), eq(courses.institutionId, tid))).get();
    if (!course) return res.status(404).json({ error: 'الكورس غير موجود' });
    const parsed = enrollSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'اختر طالباً واحداً على الأقل' });
    let added = 0;
    for (const sid of parsed.data.studentIds) {
      const student = db.select().from(users).where(and(eq(users.id, sid), eq(users.institutionId, tid), eq(users.role, 'STUDENT'))).get();
      if (!student) continue;
      const exists = db.select().from(enrollments).where(and(eq(enrollments.courseId, id), eq(enrollments.studentId, sid))).get();
      if (!exists) {
        db.insert(enrollments).values({ institutionId: tid, courseId: id, studentId: sid }).run();
        added++;
      }
    }
    res.json({ ok: true, added, course: decorate(course, tid) });
  },
);

coursesRouter.delete(
  '/:id/enroll/:studentId',
  requireRoles('PLATFORM_SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ACADEMIC_MANAGER', 'TEACHER', 'TEACHING_ASSISTANT'),
  (req, res) => {
    const tid = requireTenant(req, res);
    if (!tid) return;
    db.delete(enrollments)
      .where(
        and(
          eq(enrollments.courseId, Number(req.params.id)),
          eq(enrollments.studentId, Number(req.params.studentId)),
          eq(enrollments.institutionId, tid!),
        ),
      )
      .run();
    res.json({ ok: true });
  },
);

export { visibleCourseIds };
