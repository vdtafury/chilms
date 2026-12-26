import { and, asc, eq } from 'drizzle-orm';
import { Router } from 'express';
import { db } from '../db/client.js';
import {
  academicUnits,
  assignments,
  books,
  courses,
  enrollments,
  parentStudents,
  submissions,
  users,
} from '../db/schema.js';
import { authMw } from '../lib/auth.js';
import { getInstitute, publicUser, serializeInstitute } from '../lib/helpers.js';
import { visibleCourseIds } from './courses.js';

export const dashboardRouter = Router();
dashboardRouter.use(authMw);

function avg(values: number[]) {
  if (!values.length) return 0;
  return Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10;
}

type UserRow = typeof users.$inferSelect;
type UnitRow = typeof academicUnits.$inferSelect;
type CourseRow = typeof courses.$inferSelect;
type EnrollmentRow = typeof enrollments.$inferSelect;
type AssignmentRow = typeof assignments.$inferSelect;
type SubmissionRow = typeof submissions.$inferSelect;

function buildStudentSummary(
  student: UserRow | undefined,
  allEnrollments: EnrollmentRow[],
  allAssignments: AssignmentRow[],
  allSubmissions: SubmissionRow[],
) {
  if (!student) return null;
  const courseIds = new Set(
    allEnrollments.filter((e) => e.studentId === student.id).map((e) => e.courseId),
  );
  const myAssignments = allAssignments.filter((a) => courseIds.has(a.courseId));
  const mySubs = allSubmissions.filter((s) => s.studentId === student.id);
  const assignmentById = new Map(myAssignments.map((a) => [a.id, a]));
  const submittedIds = new Set(mySubs.map((s) => s.assignmentId));

  const graded = mySubs.filter((s) => s.status === 'graded' && s.score != null);
  const percentages = graded.map((s) => {
    const a = assignmentById.get(s.assignmentId);
    return a && a.maxScore ? (s.score! / a.maxScore) * 100 : 0;
  });
  const now = Date.now();
  return {
    student: publicUser(student),
    coursesCount: courseIds.size,
    assignmentsTotal: myAssignments.length,
    submittedCount: mySubs.length,
    gradedCount: graded.length,
    pendingCount: myAssignments.filter((a) => !submittedIds.has(a.id)).length,
    overdueCount: myAssignments.filter((a) => a.dueAt < now && !submittedIds.has(a.id)).length,
    averagePercent: avg(percentages),
  };
}

function hydrateCourses(
  courseList: CourseRow[],
  ids: number[] | null,
  userMap: Map<number, UserRow>,
  unitMap: Map<number, UnitRow>,
  enrollCountMap: Map<number, number>,
) {
  const idSet = ids ? new Set(ids) : null;
  return courseList
    .filter((c) => !idSet || idSet.has(c.id))
    .map((c) => ({
      ...c,
      teacherName: c.teacherId ? userMap.get(c.teacherId)?.fullName || '' : '',
      unitName: c.unitId ? unitMap.get(c.unitId)?.nameAr || '' : '',
      enrolledCount: enrollCountMap.get(c.id) || 0,
    }));
}

/**
 * Single parallel batch fetch — zero N+1 queries.
 * Executes a constant 8 flat queries regardless of course or student count.
 */
dashboardRouter.get('/stats', async (req, res) => {
  const role = req.user!.role;

  const [
    inst,
    allUsers,
    allUnits,
    allCourses,
    allEnrollments,
    allAssignments,
    allSubs,
    allBooks,
    visible,
  ] = await Promise.all([
    getInstitute(),
    db.select().from(users),
    db.select().from(academicUnits),
    db.select().from(courses),
    db.select().from(enrollments),
    db.select().from(assignments).orderBy(asc(assignments.dueAt)),
    db.select().from(submissions),
    db.select({ id: books.id }).from(books),
    visibleCourseIds(req),
  ]);

  const userMap = new Map(allUsers.map((u) => [u.id, u]));
  const unitMap = new Map(allUnits.map((u) => [u.id, u]));
  const enrollCountMap = new Map<number, number>();
  for (const e of allEnrollments) {
    enrollCountMap.set(e.courseId, (enrollCountMap.get(e.courseId) || 0) + 1);
  }

  const myCourses = hydrateCourses(allCourses, visible, userMap, unitMap, enrollCountMap);
  const courseById = new Map(myCourses.map((c) => [c.id, c]));

  const myAssignments = allAssignments.filter((a) => courseById.has(a.courseId));
  const assignmentById = new Map(myAssignments.map((a) => [a.id, a]));
  const mySubs = allSubs.filter((s) => assignmentById.has(s.assignmentId));

  const subsByAssignment = new Map<number, number>();
  for (const s of mySubs) {
    subsByAssignment.set(s.assignmentId, (subsByAssignment.get(s.assignmentId) || 0) + 1);
  }

  const now = Date.now();

  const courseTitleByAssignment = new Map<number, string>();
  const pendingByCourse = new Map<number, number>();
  const assignmentsByCourse = new Map<number, number>();
  const nextDueByCourse = new Map<number, number>();
  for (const a of myAssignments) {
    courseTitleByAssignment.set(a.id, courseById.get(a.courseId)?.titleAr || '');
    assignmentsByCourse.set(a.courseId, (assignmentsByCourse.get(a.courseId) || 0) + 1);
    if (a.dueAt >= now) {
      const cur = nextDueByCourse.get(a.courseId);
      if (!cur || a.dueAt < cur) nextDueByCourse.set(a.courseId, a.dueAt);
    }
  }
  for (const s of mySubs) {
    if (s.status !== 'submitted') continue;
    const a = assignmentById.get(s.assignmentId);
    if (a) pendingByCourse.set(a.courseId, (pendingByCourse.get(a.courseId) || 0) + 1);
  }

  const base: Record<string, unknown> = {
    role,
    institute: serializeInstitute(inst),
    usersTotal: allUsers.length,
    usersByRole: Object.fromEntries(
      [...new Set(allUsers.map((u) => u.role))].map((r) => [
        r,
        allUsers.filter((u) => u.role === r).length,
      ]),
    ),
    studentsTotal: allUsers.filter((u) => u.role === 'STUDENT').length,
    teachersTotal: allUsers.filter((u) => u.role === 'TEACHER' || u.role === 'TEACHING_ASSISTANT').length,
    coursesTotal: myCourses.length,
    booksTotal: allBooks.length,
    pendingGrading: mySubs.filter((s) => s.status === 'submitted').length,
    gradedCount: mySubs.filter((s) => s.status === 'graded').length,
    submissionsTotal: mySubs.length,
    upcomingAssignments: myAssignments
      .filter((a) => a.dueAt >= now - 24 * 3600 * 1000)
      .slice(0, 6)
      .map((a) => ({
        ...a,
        courseTitle: courseById.get(a.courseId)?.titleAr || '',
        accentColor: courseById.get(a.courseId)?.accentColor || '',
        submissionsCount: subsByAssignment.get(a.id) || 0,
        enrolledCount: courseById.get(a.courseId)?.enrolledCount || 0,
      })),
    recentSubmissions: [...mySubs]
      .sort((a, b) => b.submittedAt - a.submittedAt)
      .slice(0, 6)
      .map((s) => ({
        ...s,
        assignmentTitle: assignmentById.get(s.assignmentId)?.titleAr || '',
        courseTitle: courseTitleByAssignment.get(s.assignmentId) || '',
        studentName: userMap.get(s.studentId)?.fullName || '',
      })),
    enrollmentsPerCourse: myCourses.map((c) => ({
      courseId: c.id,
      titleAr: c.titleAr,
      code: c.code,
      unitName: c.unitName,
      accentColor: c.accentColor || '#7a1b3d',
      enrolledCount: c.enrolledCount,
      teacherName: c.teacherName || '',
      pendingCount: pendingByCourse.get(c.id) || 0,
      assignmentsCount: assignmentsByCourse.get(c.id) || 0,
      nextDueAt: nextDueByCourse.get(c.id) || null,
    })),
    courses: myCourses.slice(0, 8),
  };

  if (role === 'STUDENT') {
    const summary = buildStudentSummary(
      userMap.get(req.user!.id),
      allEnrollments,
      allAssignments,
      allSubs,
    );
    const ownSubs = mySubs.filter((s) => s.studentId === req.user!.id);
    const ownSubIds = new Set(ownSubs.map((s) => s.assignmentId));
    const pendingAssignments = myAssignments
      .filter((a) => !ownSubIds.has(a.id))
      .map((a) => ({
        ...a,
        courseTitle: courseById.get(a.courseId)?.titleAr || '',
        accentColor: courseById.get(a.courseId)?.accentColor || '',
      }));
    const graded = ownSubs
      .filter((s) => s.status === 'graded')
      .map((s) => {
        const a = assignmentById.get(s.assignmentId);
        return {
          ...s,
          assignmentTitle: a?.titleAr || '',
          maxScore: a?.maxScore ?? 100,
          courseTitle: a ? courseById.get(a.courseId)?.titleAr || '' : '',
        };
      })
      .sort((a, b) => (b.gradedAt || 0) - (a.gradedAt || 0))
      .slice(0, 6);
    Object.assign(base, { studentSummary: summary, pendingAssignments, recentGrades: graded });
  }

  if (role === 'PARENT') {
    const links = await db
      .select()
      .from(parentStudents)
      .where(eq(parentStudents.parentId, req.user!.id));
    Object.assign(base, {
      children: links
        .map((l) => buildStudentSummary(userMap.get(l.studentId), allEnrollments, allAssignments, allSubs))
        .filter(Boolean),
    });
  }

  res.json(base);
});

/** Student overview — used by Parent/Student/Grades views (zero N+1). */
dashboardRouter.get('/students/:id/overview', async (req, res) => {
  const role = req.user!.role;
  const studentId = Number(req.params.id);
  if (role === 'STUDENT' && studentId !== req.user!.id) {
    return res.status(403).json({ error: 'غير مصرح' });
  }
  if (role === 'PARENT') {
    const [link] = await db
      .select()
      .from(parentStudents)
      .where(and(eq(parentStudents.parentId, req.user!.id), eq(parentStudents.studentId, studentId)))
      .limit(1);
    if (!link) return res.status(403).json({ error: 'هذا الطالب غير مرتبط بحسابك' });
  }

  const [allUsers, allUnits, allCourses, allEnrollments, allAssignments, studentSubs] = await Promise.all([
    db.select().from(users),
    db.select().from(academicUnits),
    db.select().from(courses),
    db.select().from(enrollments),
    db.select().from(assignments).orderBy(asc(assignments.dueAt)),
    db.select().from(submissions).where(eq(submissions.studentId, studentId)),
  ]);

  const userMap = new Map(allUsers.map((u) => [u.id, u]));
  const student = userMap.get(studentId);
  if (!student) return res.status(404).json({ error: 'الطالب غير موجود' });

  const unitMap = new Map(allUnits.map((u) => [u.id, u]));
  const enrollCountMap = new Map<number, number>();
  for (const e of allEnrollments) {
    enrollCountMap.set(e.courseId, (enrollCountMap.get(e.courseId) || 0) + 1);
  }

  const courseIds = allEnrollments.filter((e) => e.studentId === studentId).map((e) => e.courseId);
  const studentCourses = hydrateCourses(allCourses, courseIds, userMap, unitMap, enrollCountMap);
  const courseById = new Map(studentCourses.map((c) => [c.id, c]));
  const studentAssignments = allAssignments.filter((a) => courseById.has(a.courseId));
  const subByAssignment = new Map(studentSubs.map((s) => [s.assignmentId, s]));

  res.json({
    student: publicUser(student),
    summary: buildStudentSummary(student, allEnrollments, allAssignments, studentSubs),
    courses: studentCourses,
    assignments: studentAssignments.map((a) => ({
      ...a,
      courseTitle: courseById.get(a.courseId)?.titleAr || '',
      accentColor: courseById.get(a.courseId)?.accentColor || '',
      submission: subByAssignment.get(a.id) || null,
    })),
  });
});
