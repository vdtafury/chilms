import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Sparkles,
  Users,
} from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { api, dueLabel, fmtDateTime, num } from '../api';
import { useAuth } from '../auth/AuthContext';
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  LoadingCenter,
  PageHeader,
  useAsync,
} from '../components/ui';
import type { CourseEnrollmentStat, DashboardStats } from '../types';

/**
 * Role homes are operational worklists, not stat showcases.
 * Each role gets the structure its decisions require:
 *  - Admin/Manager: exceptions first, then a course operations table + deadlines.
 *  - Teacher/TA: grading queue first, then their courses.
 *  - Student: due/overdue assignments first, then grades + continue reading.
 *  - Parent: per-child status rows (pending/overdue/average).
 */

/** Arabic count agreement — forms: [واحد، اثنان، 3–10، 11+]. */
function cnt(n: number, one: string, two: string, few: string, many: string) {
  if (n === 1) return one;
  if (n === 2) return two;
  if (n === 0) return `0 ${few}`;
  if (n >= 3 && n <= 10) return `${num(n)} ${few}`;
  return `${num(n)} ${many}`;
}

export default function DashboardPage() {
  const { user, institute } = useAuth();
  const { data, loading, error } = useAsync<DashboardStats>(() => api('/dashboard/stats'), [user?.role]);

  useEffect(() => {
    document.title = institute ? `${institute.nameAr} | الرئيسية` : 'الرئيسية | CHILMS';
  }, [institute]);

  if (loading) return <LoadingCenter text="جارٍ تجهيز لوحتك…" />;
  if (error || !data) {
    return (
      <EmptyState
        icon={<Sparkles size={28} />}
        title="تعذّر تحميل اللوحة"
        desc="حدث خطأ أثناء الاتصال بالخادم. حاول تحديث الصفحة."
      />
    );
  }

  if (user?.role === 'STUDENT') return <StudentHome data={data} />;
  if (user?.role === 'PARENT') return <ParentHome data={data} />;
  if (user?.role === 'TEACHER' || user?.role === 'TEACHING_ASSISTANT') return <TeacherHome data={data} />;
  return <AdminHome data={data} />;
}

/* ---------------- shared bits ---------------- */

function SectionTitleRow({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="text-[15px] font-bold text-ink dark:text-white">{children}</h2>
      {action}
    </div>
  );
}

function SectionLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      className="inline-flex shrink-0 items-center gap-1 text-[13px] font-bold text-primary hover:underline dark:text-accent"
    >
      {children} <ArrowLeft size={15} />
    </Link>
  );
}

/** Dense per-course operations table driven by `enrollmentsPerCourse`. */
function CourseOpsTable({ rows, showTeacher }: { rows: CourseEnrollmentStat[]; showTeacher: boolean }) {
  if (!rows.length) {
    return <p className="py-4 text-center text-sm text-ink/45 dark:text-white/45">لا توجد كورسات بعد.</p>;
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-sm">
        <thead>
          <tr className="border-b border-ink/10 text-xs text-ink/50 dark:border-white/10 dark:text-white/50">
            <th className="py-1.5 pe-3 text-start font-semibold">الكورس</th>
            {showTeacher && <th className="px-3 py-2 text-start font-semibold">المدرّس</th>}
            <th className="px-3 py-2 text-start font-semibold">مسجّلون</th>
            <th className="px-3 py-2 text-start font-semibold">واجبات</th>
            <th className="px-3 py-2 text-start font-semibold">بانتظار التصحيح</th>
            <th className="py-2 ps-3 text-start font-semibold">أقرب استحقاق</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((c) => (
            <tr key={c.courseId} className="border-b border-ink/[0.06] last:border-0 dark:border-white/[0.06]">
              <td className="py-2 pe-3">
                <span className="flex items-center gap-2.5">
                  <span
                    className="h-6 w-1 shrink-0 rounded-full opacity-80"
                    style={{ backgroundColor: c.accentColor || '#7a1b3d' }}
                    aria-hidden
                  />
                  <span className="min-w-0">
                    <Link
                      to="/app/courses"
                      className="block truncate font-bold text-ink transition-colors hover:text-primary dark:text-white dark:hover:text-accent"
                    >
                      {c.titleAr}
                    </Link>
                    <span className="text-[11px] text-ink/50 dark:text-white/50">
                      <span className="num" dir="ltr">{c.code}</span>
                      {c.unitName ? ` · ${c.unitName}` : ''}
                    </span>
                  </span>
                </span>
              </td>
              {showTeacher && (
                <td className="px-3 py-2">
                  {c.teacherName ? (
                    <span className="text-ink/75 dark:text-white/75">{c.teacherName}</span>
                  ) : (
                    <span className="font-semibold text-red-600 dark:text-red-400">غير مُسند</span>
                  )}
                </td>
              )}
              <td className="num px-3 py-2 font-semibold text-ink/80 dark:text-white/80">{num(c.enrolledCount || 0)}</td>
              <td className="num px-3 py-2 text-ink/80 dark:text-white/80">{num(c.assignmentsCount || 0)}</td>
              <td className="px-3 py-2">
                {(c.pendingCount || 0) > 0 ? (
                  <span className="num font-bold text-red-600 dark:text-red-400">{num(c.pendingCount)}</span>
                ) : (
                  <span className="num text-ink/40 dark:text-white/40">—</span>
                )}
              </td>
              <td className="py-2 ps-3 text-ink/70 dark:text-white/70">
                {c.nextDueAt ? dueLabel(c.nextDueAt) : <span className="text-ink/40 dark:text-white/40">—</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ---------------- Admin / Manager ---------------- */

function AdminHome({ data }: { data: DashboardStats }) {
  const courses = data.enrollmentsPerCourse || [];
  const isNew = (data.usersTotal || 0) <= 2 && (data.coursesTotal || 0) === 0;

  const noTeacher = courses.filter((c) => !c.teacherName).length;
  const emptyCourses = courses.filter((c) => !(c.enrolledCount > 0)).length;
  const attention: Array<{ text: string; to: string }> = [];
  if ((data.pendingGrading || 0) > 0) {
    attention.push({ text: `${num(data.pendingGrading)} تسليمات بانتظار التصحيح`, to: '/app/assignments' });
  }
  if (noTeacher > 0) {
    attention.push({ text: `${num(noTeacher)} كورسات بدون مدرّس مُسند`, to: '/app/courses' });
  }
  if (emptyCourses > 0) {
    attention.push({ text: `${num(emptyCourses)} كورسات بلا مسجّلين`, to: '/app/courses' });
  }

  const setupSteps = [
    { text: 'ابنِ الهيكل الأكاديمي (كليات وأقسام وفصول دراسية)', to: '/app/structure' },
    { text: 'أضف المستخدمين: مدرسين ومعيدين وطلاباً وأولياء أمور', to: '/app/users' },
    { text: 'أنشئ الكورسات وسجّل الطلاب، ثم ارفع الكتب وكلّف بالواجبات', to: '/app/courses' },
  ];

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="لوحة متابعة المعهد"
        subtitle={`${cnt(data.studentsTotal, 'طالب واحد', 'طالبان', 'طلاب', 'طالباً')} · ${cnt(data.teachersTotal, 'مدرّس ومعيد واحد', 'مدرّسان ومعيدان', 'مدرسين ومعيدين', 'مدرساً ومعيداً')} · ${cnt(data.coursesTotal, 'كورس واحد', 'كورسان', 'كورسات', 'كورساً')} · ${cnt(data.booksTotal, 'كتاب واحد', 'كتابان', 'كتب', 'كتاباً')} في المكتبة`}
      />

      {isNew && (
        <Card className="mb-6 p-5">
          <SectionTitleRow>خطوات بدء التشغيل</SectionTitleRow>
          <div>
            {setupSteps.map((s, i) => (
              <Link
                key={s.to}
                to={s.to}
                className="group flex items-center gap-3 border-t border-ink/[0.06] py-3 first:border-t-0 dark:border-white/[0.06]"
              >
                <span className="num flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary dark:bg-accent/15 dark:text-accent">
                  {num(i + 1)}
                </span>
                <span className="flex-1 text-sm font-semibold text-ink/85 transition-colors group-hover:text-primary dark:text-white/85 dark:group-hover:text-accent">
                  {s.text}
                </span>
                <ArrowLeft size={16} className="text-ink/35 transition-colors group-hover:text-primary dark:text-white/35 dark:group-hover:text-accent" />
              </Link>
            ))}
          </div>
        </Card>
      )}

      {attention.length > 0 && (
        <Card className="mb-6 p-5">
          <h2 className="mb-1 flex items-center gap-2 text-[15px] font-bold text-ink dark:text-white">
            <AlertTriangle size={17} className="text-amber-600 dark:text-amber-400" /> يحتاج متابعة
          </h2>
          <div>
            {attention.map((it) => (
              <Link
                key={it.text}
                to={it.to}
                className="group flex items-center gap-2.5 border-t border-ink/[0.06] py-2.5 text-sm font-semibold text-ink/85 transition-colors hover:text-primary dark:border-white/[0.06] dark:text-white/85 dark:hover:text-accent"
              >
                <span className="flex-1">{it.text}</span>
                <ArrowLeft size={16} className="text-ink/35 transition-colors group-hover:text-primary dark:text-white/35 dark:group-hover:text-accent" />
              </Link>
            ))}
          </div>
        </Card>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <SectionTitleRow action={<SectionLink to="/app/courses">كل الكورسات</SectionLink>}>
            حالة الكورسات
          </SectionTitleRow>
          <CourseOpsTable rows={courses} showTeacher />
          {courses.length > 0 && (
            <p className="mt-4 border-t border-ink/10 pt-3 text-xs text-ink/55 dark:border-white/10 dark:text-white/55">
              الإجمالي: {num(courses.reduce((s, c) => s + (c.enrolledCount || 0), 0))} مسجّلين ·{' '}
              {num(courses.reduce((s, c) => s + (c.pendingCount || 0), 0))} بانتظار التصحيح
            </p>
          )}
        </Card>

        <div className="space-y-6">
        <Card className="p-5">
          <SectionTitleRow action={<SectionLink to="/app/assignments">الواجبات</SectionLink>}>
            أقرب الاستحقاقات
          </SectionTitleRow>
          <div className="space-y-1">
            {(data.upcomingAssignments || []).map((a) => (
              <Link
                key={a.id}
                to="/app/assignments"
                className="block rounded-lg px-2 py-2 transition-colors hover:bg-primary/[0.04] dark:hover:bg-white/[0.04]"
              >
                <span className="flex items-center gap-2.5">
                  <span
                    className="h-8 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: a.accentColor || '#7a1b3d' }}
                    aria-hidden
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-ink dark:text-white">{a.titleAr}</span>
                    <span className="block text-xs text-ink/50 dark:text-white/50">{a.courseTitle}</span>
                    {(a.submissionsCount || 0) > 0 ? (
                      <span className="block text-xs text-ink/50 dark:text-white/50">
                        {num(a.submissionsCount || 0)} من {num(a.enrolledCount || 0)} سلّموا
                      </span>
                    ) : (
                      <span className="block text-xs font-semibold text-red-600 dark:text-red-400">
                        لا تسليمات بعد · {num(a.enrolledCount || 0)} مسجّلون
                      </span>
                    )}
                  </span>
                  <Badge color={a.dueAt < Date.now() ? '#dc2626' : '#b45309'}>{dueLabel(a.dueAt)}</Badge>
                </span>
              </Link>
            ))}
            {!(data.upcomingAssignments || []).length && (
              <p className="py-3 text-sm text-ink/45 dark:text-white/45">لا توجد واجبات قريبة الاستحقاق.</p>
            )}
          </div>
        </Card>

        <Card className="p-5">
          <SectionTitleRow action={<SectionLink to="/app/users">المستخدمون</SectionLink>}>مجتمع المعهد</SectionTitleRow>
          <div className="divide-y divide-ink/[0.06] dark:divide-white/[0.06]">
            {[
              { label: 'طلاب', n: data.usersByRole?.STUDENT || 0 },
              { label: 'مدرسون', n: data.usersByRole?.TEACHER || 0 },
              { label: 'معيدون', n: data.usersByRole?.TEACHING_ASSISTANT || 0 },
              { label: 'إدارة أكاديمية', n: data.usersByRole?.ACADEMIC_MANAGER || 0 },
              { label: 'أولياء أمور', n: data.usersByRole?.PARENT || 0 },
            ].map((r) => (
              <Link
                key={r.label}
                to="/app/users"
                className="group flex items-center justify-between py-2 text-sm first:pt-0 last:pb-0"
              >
                <span className="font-semibold text-ink/75 transition-colors group-hover:text-primary dark:text-white/75 dark:group-hover:text-accent">
                  {r.label}
                </span>
                <span className="num font-bold text-ink dark:text-white">{num(r.n)}</span>
              </Link>
            ))}
          </div>
        </Card>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Teacher / TA ---------------- */

function TeacherHome({ data }: { data: DashboardStats }) {
  const pending = (data.recentSubmissions || []).filter((s) => s.status === 'submitted');
  const courses = data.enrollmentsPerCourse || [];

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="صندوق التصحيح"
        subtitle={`${cnt(data.coursesTotal, 'كورس واحد', 'كورسان', 'كورسات', 'كورساً')} · ${cnt(data.pendingGrading, 'تسليم واحد بانتظار التصحيح', 'تسليمان بانتظار التصحيح', 'تسليمات بانتظار التصحيح', 'تسليماً بانتظار التصحيح')} · ${cnt(data.gradedCount, 'تسليم واحد مُصحَّح', 'تسليمان مُصحَّحان', 'تسليمات مُصحَّحة', 'تسليماً مُصححاً')}`}
      />

      <Card className="mb-6 p-5">
        <SectionTitleRow action={<SectionLink to="/app/assignments">صندوق التصحيح الكامل</SectionLink>}>
          تسليمات بانتظار تصحيحك
        </SectionTitleRow>
        {pending.length ? (
          <div className="divide-y divide-ink/[0.06] dark:divide-white/[0.06]">
            {pending.map((s) => (
              <Link
                key={s.id}
                to="/app/assignments"
                className="group flex items-center gap-3 py-3 first:pt-1 last:pb-1"
              >
                <Avatar name={s.studentName || '؟'} size={38} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold text-ink transition-colors group-hover:text-primary dark:text-white dark:group-hover:text-accent">
                    {s.studentName}
                  </span>
                  <span className="block truncate text-xs text-ink/50 dark:text-white/50">
                    {s.assignmentTitle}
                    {s.courseTitle ? ` · ${s.courseTitle}` : ''} · {fmtDateTime(s.submittedAt)}
                  </span>
                </span>
                <Badge color="#b45309">بانتظار التصحيح</Badge>
              </Link>
            ))}
          </div>
        ) : (
          <p className="flex items-center gap-2 py-2 text-sm font-semibold text-success">
            <CheckCircle2 size={17} /> لا توجد تسليمات معلّقة — كل شيء مُصحّح.
          </p>
        )}
      </Card>

      <Card className="p-5">
        <SectionTitleRow action={<SectionLink to="/app/courses">كورساتي</SectionLink>}>حالة كورساتي</SectionTitleRow>
        <CourseOpsTable rows={courses} showTeacher={false} />
      </Card>
    </div>
  );
}

/* ---------------- Student ---------------- */

function StudentHome({ data }: { data: DashboardStats }) {
  const summary = data.studentSummary;
  const pending = [...(data.pendingAssignments || [])].sort((a, b) => a.dueAt - b.dueAt);
  const grades = data.recentGrades || [];
  const lastRead = (() => {
    try {
      return JSON.parse(localStorage.getItem('chilms_last_read') || 'null');
    } catch {
      return null;
    }
  })();

  const summaryBits = [
    cnt(summary?.coursesCount || 0, 'كورس واحد', 'كورسان', 'كورسات', 'كورساً'),
    cnt(summary?.pendingCount || 0, 'واجب واحد معلّق', 'واجبان معلقان', 'واجبات معلّقة', 'واجباً معلقاً'),
  ];
  if ((summary?.overdueCount || 0) > 0) {
    summaryBits.push(cnt(summary!.overdueCount, 'واجب واحد متأخر', 'واجبان متأخران', 'واجبات متأخرة', 'واجباً متأخراً'));
  }
  if ((summary?.averagePercent || 0) > 0) summaryBits.push(`المتوسط ${summary!.averagePercent}%`);

  return (
    <div className="animate-fade-up">
      <PageHeader title="لوحتي الدراسية" subtitle={summaryBits.join(' · ')} />

      {lastRead && (
        <Card className="mb-6 flex flex-wrap items-center gap-3 px-5 py-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary dark:bg-accent/15 dark:text-accent" aria-hidden>
            <BookOpen size={19} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-primary dark:text-accent">تابع القراءة</p>
            <p className="truncate text-sm font-bold text-ink dark:text-white">{lastRead.bookTitle}</p>
            <p className="truncate text-xs text-ink/55 dark:text-white/55">{lastRead.chapterTitle}</p>
          </div>
          <Link to={`/app/library/${lastRead.bookId}/read?chapter=${lastRead.chapterId}`}>
            <Button variant="accent">أكمل القراءة</Button>
          </Link>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <SectionTitleRow action={<SectionLink to="/app/assignments">كل الواجبات</SectionLink>}>
            واجبات بانتظارك
          </SectionTitleRow>
          {pending.length ? (
            <div className="divide-y divide-ink/[0.06] dark:divide-white/[0.06]">
              {pending.map((a) => {
                const overdue = a.dueAt < Date.now();
                return (
                  <Link key={a.id} to="/app/assignments" className="group flex items-center gap-3 py-3 first:pt-1 last:pb-1">
                    <span
                      className="h-9 w-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: a.accentColor || '#7a1b3d' }}
                      aria-hidden
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold text-ink transition-colors group-hover:text-primary dark:text-white dark:group-hover:text-accent">
                        {a.titleAr}
                      </span>
                      <span className="block truncate text-xs text-ink/50 dark:text-white/50">
                        {a.courseTitle} · النهاية {num(a.maxScore)}
                      </span>
                    </span>
                    <Badge color={overdue ? '#dc2626' : '#b45309'}>{dueLabel(a.dueAt)}</Badge>
                  </Link>
                );
              })}
            </div>
          ) : (
            <p className="flex items-center gap-2 py-2 text-sm font-semibold text-success">
              <CheckCircle2 size={17} /> لا توجد واجبات معلّقة — أحسنت.
            </p>
          )}
        </Card>

        <Card className="p-5">
          <SectionTitleRow action={<SectionLink to="/app/grades">درجاتي</SectionLink>}>آخر الدرجات</SectionTitleRow>
          {grades.length ? (
            <div className="divide-y divide-ink/[0.06] dark:divide-white/[0.06]">
              {grades.map((g) => {
                const pct = g.maxScore && g.score != null ? Math.round((g.score / g.maxScore) * 100) : 0;
                return (
                  <div key={g.id} className="flex items-center justify-between gap-3 py-2.5 first:pt-1 last:pb-1">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-ink dark:text-white">{g.assignmentTitle}</p>
                      <p className="truncate text-xs text-ink/50 dark:text-white/50">{g.courseTitle}</p>
                    </div>
                    <span className="num shrink-0 text-sm font-bold text-ink dark:text-white">
                      {g.score} / {g.maxScore}
                      <span className="font-semibold text-ink/45 dark:text-white/45"> · {pct}%</span>
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="py-2 text-sm text-ink/45 dark:text-white/45">لا توجد درجات بعد — سلّم أول واجب.</p>
          )}
        </Card>
      </div>
    </div>
  );
}

/* ---------------- Parent ---------------- */

function ParentHome({ data }: { data: DashboardStats }) {
  const children = data.children || [];

  return (
    <div className="animate-fade-up">
      <PageHeader title="متابعة الأبناء" subtitle="حالة كل ابن: واجبات معلّقة ومتأخرات ومتوسط الدرجات" />

      {children.length ? (
        <Card>
          <div className="divide-y divide-ink/[0.06] dark:divide-white/[0.06]">
            {children.map((c) => (
              <div key={c.student.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
                <Avatar name={c.student.fullName} size={42} />
                <div className="min-w-[140px] flex-1">
                  <p className="truncate text-sm font-bold text-ink dark:text-white">{c.student.fullName}</p>
                  <p className="num truncate text-xs text-ink/50 dark:text-white/50" dir="ltr">
                    {c.student.code || c.student.email}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px] text-ink/65 dark:text-white/65">
                  {c.averagePercent > 0 && (
                    <span>
                      المتوسط{' '}
                      <b className="num text-ink dark:text-white">{c.averagePercent}%</b>
                    </span>
                  )}
                  <span>
                    <b className="num text-ink dark:text-white">{num(c.pendingCount)}</b> واجبات معلّقة
                  </span>
                  {c.overdueCount > 0 && <Badge color="#dc2626">{num(c.overdueCount)} متأخرة</Badge>}
                </div>
                <Link to="/app/grades">
                  <Button variant="outline" className="min-h-[36px] px-3 py-1.5 text-xs">
                    التفاصيل والدرجات
                  </Button>
                </Link>
              </div>
            ))}
          </div>
        </Card>
      ) : (
        <EmptyState
          icon={<Users size={28} />}
          title="لا يوجد أبناء مرتبطون بحسابك بعد"
          desc="تواصل مع إدارة المعهد لربط حسابك بأبنائك الطلاب."
        />
      )}
    </div>
  );
}
