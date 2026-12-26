import { and, asc, desc, eq } from 'drizzle-orm';
import { Router } from 'express';
import { z } from 'zod';
import { db } from '../db/client.js';
import { assignments, courses, enrollments, submissions, users } from '../db/schema.js';
import { authMw, requireRoles, requireTenant } from '../lib/auth.js';
import { notify, notifyMany, publicUser } from '../lib/helpers.js';
import { visibleCourseIds } from './courses.js';

export const assignmentsRouter = Router();
assignmentsRouter.use(authMw);

const assignmentSchema = z.object({
  courseId: z.number(),
  titleAr: z.string().min(1, 'عنوان الواجب مطلوب'),
  description: z.string().default(''),
  dueAt: z.number(),
  maxScore: z.number().int().min(1).default(100),
});

function getCourse(courseId: number, tid: number) {
  return db.select().from(courses).where(and(eq(courses.id, courseId), eq(courses.institutionId, tid))).get();
}

function canTeachCourse(req: import('express').Request, course: typeof courses.$inferSelect) {
  const role = req.user!.role;
  if (role === 'INSTITUTION_ADMIN' || role === 'ACADEMIC_MANAGER' || role === 'PLATFORM_SUPER_ADMIN') return true;
  return course.teacherId === req.user!.id || course.taId === req.user!.id;
}

function decorate(a: typeof assignments.$inferSelect, tid: number, req: import('express').Request) {
  const course = getCourse(a.courseId, tid);
  const subs = db.select().from(submissions).where(eq(submissions.assignmentId, a.id)).all();
  const enrolled = db.select().from(enrollments).where(eq(enrollments.courseId, a.courseId)).all().length;
  const mySubmission =
    req.user!.role === 'STUDENT'
      ? subs.find((s) => s.studentId === req.user!.id) || null
      : null;
  return {
    ...a,
    courseTitle: course?.titleAr || '',
    courseCode: course?.code || '',
    accentColor: course?.accentColor || '',
    enrolledCount: enrolled,
    submissionsCount: subs.length,
    gradedCount: subs.filter((s) => s.status === 'graded').length,
    mySubmission: mySubmission
      ? { ...mySubmission, student: studentOf(mySubmission.studentId) }
      : null,
  };
}

function studentOf(id: number) {
  const s = db.select().from(users).where(eq(users.id, id)).get();
  return s ? publicUser(s) : null;
}

assignmentsRouter.get('/', (req, res) => {
  const tid = requireTenant(req, res);
  if (!tid) return;
  let rows = db
    .select()
    .from(assignments)
    .where(eq(assignments.institutionId, tid))
    .orderBy(asc(assignments.dueAt))
    .all();
  const visible = visibleCourseIds(req, tid);
  if (visible) rows = rows.filter((a) => visible.includes(a.courseId));
  if (req.user!.role === 'PARENT') {
    return res.status(403).json({ error: 'صفحة أولياء الأمور من لوحة المتابعة' });
  }
  res.json(rows.map((a) => decorate(a, tid, req)));
});

assignmentsRouter.post('/', requireRoles('PLATFORM_SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ACADEMIC_MANAGER', 'TEACHER', 'TEACHING_ASSISTANT'), (req, res) => {
  const tid = requireTenant(req, res);
  if (!tid) return;
  const parsed = assignmentSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'بيانات غير صحيحة' });
  const course = getCourse(parsed.data.courseId, tid);
  if (!course) return res.status(404).json({ error: 'الكورس غير موجود' });
  if (!canTeachCourse(req, course)) return res.status(403).json({ error: 'ليس لديك صلاحية على هذا الكورس' });
  const row = db
    .insert(assignments)
    .values({ ...parsed.data, institutionId: tid, teacherId: req.user!.id })
    .returning()
    .get();
  const students = db.select().from(enrollments).where(eq(enrollments.courseId, course.id)).all().map((e) => e.studentId);
  notifyMany(tid, students, `واجب جديد: ${row.titleAr}`, `في كورس ${course.titleAr} — الموعد النهائي ${new Date(row.dueAt).toLocaleDateString('ar-EG-u-nu-latn')}`, 'assignment', '/app/assignments');
  res.status(201).json(decorate(row, tid, req));
});

assignmentsRouter.get('/:id', (req, res) => {
  const tid = requireTenant(req, res);
  if (!tid) return;
  const id = Number(req.params.id);
  const a = db.select().from(assignments).where(and(eq(assignments.id, id), eq(assignments.institutionId, tid))).get();
  if (!a) return res.status(404).json({ error: 'الواجب غير موجود' });
  const course = getCourse(a.courseId, tid);
  const visible = visibleCourseIds(req, tid);
  if (visible && course && !visible.includes(course.id)) return res.status(403).json({ error: 'غير مصرح' });
  const subs = db
    .select()
    .from(submissions)
    .where(eq(submissions.assignmentId, id))
    .orderBy(desc(submissions.submittedAt))
    .all()
    .map((s) => ({ ...s, student: studentOf(s.studentId) }));
  const base = decorate(a, tid, req);
  // Students only ever see their own submission.
  const visibleSubs = req.user!.role === 'STUDENT' ? subs.filter((s) => s.studentId === req.user!.id) : subs;
  res.json({ ...base, submissions: visibleSubs });
});

assignmentsRouter.patch('/:id', requireRoles('PLATFORM_SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ACADEMIC_MANAGER', 'TEACHER', 'TEACHING_ASSISTANT'), (req, res) => {
  const tid = requireTenant(req, res);
  if (!tid) return;
  const id = Number(req.params.id);
  const a = db.select().from(assignments).where(and(eq(assignments.id, id), eq(assignments.institutionId, tid))).get();
  if (!a) return res.status(404).json({ error: 'غير موجود' });
  const course = getCourse(a.courseId, tid);
  if (course && !canTeachCourse(req, course)) return res.status(403).json({ error: 'ليس لديك صلاحية' });
  const parsed = assignmentSchema.partial().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'بيانات غير صحيحة' });
  const updated = db.update(assignments).set({ ...parsed.data, updatedAt: Date.now() }).where(eq(assignments.id, id)).returning().get();
  res.json(decorate(updated, tid, req));
});

assignmentsRouter.delete('/:id', requireRoles('PLATFORM_SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ACADEMIC_MANAGER', 'TEACHER', 'TEACHING_ASSISTANT'), (req, res) => {
  const tid = requireTenant(req, res);
  if (!tid) return;
  const id = Number(req.params.id);
  db.delete(submissions).where(eq(submissions.assignmentId, id)).run();
  db.delete(assignments).where(and(eq(assignments.id, id), eq(assignments.institutionId, tid))).run();
  res.json({ ok: true });
});

// --- Submissions ------------------------------------------------------------
const submissionSchema = z.object({
  content: z.string().default(''),
  fileName: z.string().default(''),
});

assignmentsRouter.post('/:id/submissions', requireRoles('STUDENT'), (req, res) => {
  const tid = requireTenant(req, res);
  if (!tid) return;
  const id = Number(req.params.id);
  const a = db.select().from(assignments).where(and(eq(assignments.id, id), eq(assignments.institutionId, tid))).get();
  if (!a) return res.status(404).json({ error: 'الواجب غير موجود' });
  const enrolled = db
    .select()
    .from(enrollments)
    .where(and(eq(enrollments.courseId, a.courseId), eq(enrollments.studentId, req.user!.id)))
    .get();
  if (!enrolled) return res.status(403).json({ error: 'أنت غير مسجل في هذا الكورس' });
  const parsed = submissionSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'بيانات غير صحيحة' });
  if (!parsed.data.content.trim() && !parsed.data.fileName.trim()) {
    return res.status(400).json({ error: 'اكتب إجابتك أو ارفق اسم ملف على الأقل' });
  }
  const existing = db
    .select()
    .from(submissions)
    .where(and(eq(submissions.assignmentId, id), eq(submissions.studentId, req.user!.id)))
    .get();
  let row: typeof submissions.$inferSelect;
  if (existing) {
    row = db
      .update(submissions)
      .set({
        content: parsed.data.content,
        fileName: parsed.data.fileName,
        status: 'submitted',
        score: null,
        submittedAt: Date.now(),
      })
      .where(eq(submissions.id, existing.id))
      .returning()
      .get();
  } else {
    row = db
      .insert(submissions)
      .values({ institutionId: tid, assignmentId: id, studentId: req.user!.id, ...parsed.data })
      .returning()
      .get();
  }
  const course = getCourse(a.courseId, tid);
  const recipients = [course?.teacherId, course?.taId].filter(Boolean) as number[];
  notifyMany(tid, recipients, `تسليم جديد: ${a.titleAr}`, `سلّم ${req.user!.fullName} واجب ${course?.titleAr || ''}`, 'submission', '/app/assignments');
  res.status(201).json({ ...row, student: studentOf(row.studentId) });
});

const gradeSchema = z.object({
  score: z.number().min(0),
  feedback: z.string().default(''),
});

assignmentsRouter.post(
  '/:id/submissions/:submissionId/grade',
  requireRoles('PLATFORM_SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ACADEMIC_MANAGER', 'TEACHER', 'TEACHING_ASSISTANT'),
  (req, res) => {
    const tid = requireTenant(req, res);
    if (!tid) return;
    const a = db.select().from(assignments).where(eq(assignments.id, Number(req.params.id))).get();
    if (!a) return res.status(404).json({ error: 'الواجب غير موجود' });
    const course = getCourse(a.courseId, tid);
    if (course && !canTeachCourse(req, course)) return res.status(403).json({ error: 'ليس لديك صلاحية تصحيح هذا الواجب' });
    const parsed = gradeSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'درجة غير صحيحة' });
    if (parsed.data.score > a.maxScore) return res.status(400).json({ error: `الدرجة أعلى من النهاية العظمى (${a.maxScore})` });
    const sub = db
      .update(submissions)
      .set({ score: parsed.data.score, feedback: parsed.data.feedback, status: 'graded', gradedAt: Date.now(), gradedBy: req.user!.id })
      .where(and(eq(submissions.id, Number(req.params.submissionId)), eq(submissions.institutionId, tid)))
      .returning()
      .get();
    if (!sub) return res.status(404).json({ error: 'التسليم غير موجود' });
    notify(tid, sub.studentId, `تم تصحيح واجب: ${a.titleAr}`, `درجتك: ${parsed.data.score} من ${a.maxScore}`, 'grade', '/app/grades');
    res.json({ ...sub, student: studentOf(sub.studentId) });
  },
);

/** Grading inbox: pending submissions for courses the caller teaches. */
assignmentsRouter.get('/inbox/pending', requireRoles('PLATFORM_SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ACADEMIC_MANAGER', 'TEACHER', 'TEACHING_ASSISTANT'), (req, res) => {
  const tid = requireTenant(req, res);
  if (!tid) return;
  const visible = visibleCourseIds(req, tid);
  const rows = db
    .select()
    .from(assignments)
    .where(eq(assignments.institutionId, tid))
    .all()
    .filter((a) => !visible || visible.includes(a.courseId));
  const courseIds = new Set(rows.map((a) => a.id));
  const pending = db
    .select()
    .from(submissions)
    .where(and(eq(submissions.institutionId, tid), eq(submissions.status, 'submitted')))
    .orderBy(desc(submissions.submittedAt))
    .all()
    .filter((s) => courseIds.has(s.assignmentId));
  res.json(
    pending.map((s) => {
      const a = rows.find((x) => x.id === s.assignmentId)!;
      const course = getCourse(a.courseId, tid);
      return {
        ...s,
        student: studentOf(s.studentId),
        assignmentTitle: a.titleAr,
        assignmentId: a.id,
        courseTitle: course?.titleAr || '',
        maxScore: a.maxScore,
      };
    }),
  );
});
