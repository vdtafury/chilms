import { and, asc, eq } from 'drizzle-orm';
import { Router } from 'express';
import { db } from '../db/client.js';
import {
  academicUnits,
  assignments,
  books,
  courses,
  enrollments,
  institutions,
  parentStudents,
  submissions,
  users,
} from '../db/schema.js';
import { authMw } from '../lib/auth.js';
import { publicUser } from '../lib/helpers.js';
import { safeParseTheme } from './institutions.js';
import { visibleCourseIds } from './courses.js';

export const dashboardRouter = Router();
dashboardRouter.use(authMw);

function avg(values: number[]) {
  if (!values.length) return 0;
  return Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10;
}

function studentSummary(studentId: number, tid: number) {
  const student = db.select().from(users).where(eq(users.id, studentId)).get();
  if (!student) return null;
  const courseIds = db
    .select()
    .from(enrollments)
    .where(and(eq(enrollments.institutionId, tid), eq(enrollments.studentId, studentId)))
    .all()
    .map((e) => e.courseId);
  const myAssignments = db
    .select()
    .from(assignments)
    .where(eq(assignments.institutionId, tid))
    .all()
    .filter((a) => courseIds.includes(a.courseId));
  const mySubs = db
    .select()
    .from(submissions)
    .where(and(eq(submissions.institutionId, tid), eq(submissions.studentId, studentId)))
    .all();
  const graded = mySubs.filter((s) => s.status === 'graded' && s.score != null);
  const percentages = graded.map((s) => {
    const a = myAssignments.find((x) => x.id === s.assignmentId);
    return a ? (s.score! / a.maxScore) * 100 : 0;
  });
  const now = Date.now();
  return {
    student: publicUser(student),
    coursesCount: courseIds.length,
    assignmentsTotal: myAssignments.length,
    submittedCount: mySubs.length,
    gradedCount: graded.length,
    pendingCount: myAssignments.filter((a) => !mySubs.some((s) => s.assignmentId === a.id)).length,
    overdueCount: myAssignments.filter((a) => a.dueAt < now && !mySubs.some((s) => s.assignmentId === a.id)).length,
    averagePercent: avg(percentages),
  };
}

function courseRows(tid: number, ids: number[] | null) {
  return db
    .select()
    .from(courses)
    .where(eq(courses.institutionId, tid))
    .all()
    .filter((c) => !ids || ids.includes(c.id))
    .map((c) => {
      const teacher = c.teacherId ? db.select().from(users).where(eq(users.id, c.teacherId)).get() : null;
      const unit = c.unitId ? db.select().from(academicUnits).where(eq(academicUnits.id, c.unitId)).get() : null;
      return {
        ...c,
        teacherName: teacher?.fullName || '',
        unitName: unit?.nameAr || '',
        enrolledCount: db.select().from(enrollments).where(eq(enrollments.courseId, c.id)).all().length,
      };
    });
}

dashboardRouter.get('/stats', (req, res) => {
  const role = req.user!.role;

  // ---- Platform Super Admin (no tenant selected) -------------------------
  if (role === 'PLATFORM_SUPER_ADMIN' && !req.tenantId) {
    const insts = db.select().from(institutions).all();
    const allUsers = db.select().from(users).all();
    const allCourses = db.select().from(courses).all();
    res.json({
      scope: 'platform',
      institutionsTotal: insts.length,
      institutionsActive: insts.filter((i) => i.status === 'active').length,
      institutionsTrial: insts.filter((i) => i.status === 'trial').length,
      usersTotal: allUsers.filter((u) => u.role !== 'PLATFORM_SUPER_ADMIN').length,
      coursesTotal: allCourses.length,
      institutions: insts.map((i) => ({
        id: i.id,
        slug: i.slug,
        nameAr: i.nameAr,
        nameEn: i.nameEn,
        type: i.type,
        status: i.status,
        plan: i.plan,
        theme: safeParseTheme(i.themeJson),
        users: allUsers.filter((u) => u.institutionId === i.id).length,
        students: allUsers.filter((u) => u.institutionId === i.id && u.role === 'STUDENT').length,
        courses: allCourses.filter((c) => c.institutionId === i.id).length,
        createdAt: i.createdAt,
      })),
    });
    return;
  }

  const tid = req.tenantId!;
  const inst = db.select().from(institutions).where(eq(institutions.id, tid)).get();
  const tenantUsers = db.select().from(users).where(eq(users.institutionId, tid)).all();
  const visible = visibleCourseIds(req, tid);
  const myCourses = courseRows(tid, visible);
  const courseIdSet = new Set(myCourses.map((c) => c.id));

  const myAssignments = db
    .select()
    .from(assignments)
    .where(eq(assignments.institutionId, tid))
    .orderBy(asc(assignments.dueAt))
    .all()
    .filter((a) => courseIdSet.has(a.courseId));
  const mySubs = db
    .select()
    .from(submissions)
    .where(eq(submissions.institutionId, tid))
    .all()
    .filter((s) => courseIdSet.has(myAssignments.find((a) => a.id === s.assignmentId)?.courseId ?? -1));

  const now = Date.now();
  const base: Record<string, unknown> = {
    scope: 'tenant',
    role,
    institution: inst
      ? { ...inst, theme: safeParseTheme(inst.themeJson) }
      : null,
    usersTotal: tenantUsers.length,
    usersByRole: Object.fromEntries(
      [...new Set(tenantUsers.map((u) => u.role))].map((r) => [r, tenantUsers.filter((u) => u.role === r).length]),
    ),
    studentsTotal: tenantUsers.filter((u) => u.role === 'STUDENT').length,
    teachersTotal: tenantUsers.filter((u) => u.role === 'TEACHER' || u.role === 'TEACHING_ASSISTANT').length,
    coursesTotal: myCourses.length,
    booksTotal: db.select().from(books).where(eq(books.institutionId, tid)).all().length,
    pendingGrading: mySubs.filter((s) => s.status === 'submitted').length,
    gradedCount: mySubs.filter((s) => s.status === 'graded').length,
    submissionsTotal: mySubs.length,
    upcomingAssignments: myAssignments
      .filter((a) => a.dueAt >= now - 24 * 3600 * 1000)
      .slice(0, 6)
      .map((a) => ({
        ...a,
        courseTitle: myCourses.find((c) => c.id === a.courseId)?.titleAr || '',
        submissionsCount: mySubs.filter((s) => s.assignmentId === a.id).length,
      })),
    recentSubmissions: mySubs
      .sort((a, b) => b.submittedAt - a.submittedAt)
      .slice(0, 6)
      .map((s) => {
        const a = myAssignments.find((x) => x.id === s.assignmentId);
        const student = db.select().from(users).where(eq(users.id, s.studentId)).get();
        return { ...s, assignmentTitle: a?.titleAr || '', studentName: student?.fullName || '' };
      }),
    enrollmentsPerCourse: myCourses.map((c) => ({
      courseId: c.id,
      titleAr: c.titleAr,
      code: c.code,
      accentColor: c.accentColor || '#7a1b3d',
      enrolledCount: c.enrolledCount,
    })),
    courses: myCourses.slice(0, 8),
  };

  if (role === 'STUDENT') {
    const summary = studentSummary(req.user!.id, tid);
    // IMPORTANT: only this student's own submissions (mySubs above is course-wide for staff views).
    const ownSubs = mySubs.filter((s) => s.studentId === req.user!.id);
    const pendingAssignments = myAssignments
      .filter((a) => !ownSubs.some((s) => s.assignmentId === a.id))
      .map((a) => ({ ...a, courseTitle: myCourses.find((c) => c.id === a.courseId)?.titleAr || '' }));
    const graded = ownSubs
      .filter((s) => s.status === 'graded')
      .map((s) => {
        const a = myAssignments.find((x) => x.id === s.assignmentId);
        return { ...s, assignmentTitle: a?.titleAr || '', maxScore: a?.maxScore ?? 100, courseTitle: myCourses.find((c) => c.id === a?.courseId)?.titleAr || '' };
      })
      .sort((a, b) => (b.gradedAt || 0) - (a.gradedAt || 0))
      .slice(0, 6);
    Object.assign(base, { studentSummary: summary, pendingAssignments, recentGrades: graded });
  }

  if (role === 'PARENT') {
    const links = db.select().from(parentStudents).where(eq(parentStudents.parentId, req.user!.id)).all();
    Object.assign(base, {
      children: links.map((l) => studentSummary(l.studentId, tid)).filter(Boolean),
    });
  }

  res.json(base);
});

/** Student overview — used by Parent/Student/Grades views. */
dashboardRouter.get('/students/:id/overview', (req, res) => {
  const role = req.user!.role;
  const tid = req.tenantId;
  if (!tid) return res.status(400).json({ error: 'اختر مؤسسة أولاً' });
  const studentId = Number(req.params.id);
  if (role === 'STUDENT' && studentId !== req.user!.id) return res.status(403).json({ error: 'غير مصرح' });
  if (role === 'PARENT') {
    const link = db
      .select()
      .from(parentStudents)
      .where(and(eq(parentStudents.parentId, req.user!.id), eq(parentStudents.studentId, studentId)))
      .get();
    if (!link) return res.status(403).json({ error: 'هذا الطالب غير مرتبط بحسابك' });
  }
  const student = db.select().from(users).where(and(eq(users.id, studentId), eq(users.institutionId, tid))).get();
  if (!student) return res.status(404).json({ error: 'الطالب غير موجود' });

  const courseIds = db
    .select()
    .from(enrollments)
    .where(and(eq(enrollments.institutionId, tid), eq(enrollments.studentId, studentId)))
    .all()
    .map((e) => e.courseId);
  const studentCourses = courseRows(tid, courseIds);
  const studentAssignments = db
    .select()
    .from(assignments)
    .where(eq(assignments.institutionId, tid))
    .orderBy(asc(assignments.dueAt))
    .all()
    .filter((a) => courseIds.includes(a.courseId));
  const studentSubs = db
    .select()
    .from(submissions)
    .where(and(eq(submissions.institutionId, tid), eq(submissions.studentId, studentId)))
    .all();

  res.json({
    student: publicUser(student),
    summary: studentSummary(studentId, tid),
    courses: studentCourses,
    assignments: studentAssignments.map((a) => {
      const sub = studentSubs.find((s) => s.assignmentId === a.id) || null;
      return {
        ...a,
        courseTitle: studentCourses.find((c) => c.id === a.courseId)?.titleAr || '',
        accentColor: studentCourses.find((c) => c.id === a.courseId)?.accentColor || '',
        submission: sub,
      };
    }),
  });
});
