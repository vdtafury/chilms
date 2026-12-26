import {
  ArrowLeft,
  Award,
  BookOpen,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ClipboardList,
  Clock,
  FileCheck2,
  GraduationCap,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api, dueLabel, fmtDateTime, num } from '../api';
import { useAuth } from '../auth/AuthContext';
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  INSTITUTION_TYPE_LABELS,
  LoadingCenter,
  PageHeader,
  ProgressBar,
  StatCard,
  useAsync,
} from '../components/ui';
import type { DashboardStats } from '../types';

const CHART_COLORS = ['#7a1b3d', '#f48e06', '#00c451', '#d80089', '#eab830', '#1e40af', '#059669'];

export default function DashboardPage() {
  const { user, institution, tenantId } = useAuth();
  const { data, loading, error } = useAsync<DashboardStats>(
    () => api('/dashboard/stats'),
    [user?.role, tenantId],
  );

  useEffect(() => {
    document.title =
      institution?.slug === 'chi' ? 'بوابة معهد القاهرة العالي | الرئيسية' : 'الرئيسية | CHILMS';
  }, [institution?.slug]);

  if (loading) return <LoadingCenter text="جارٍ تجهيز لوحتك…" />;
  if (error || !data) {
    return (
      <EmptyState
        icon={<Sparkles size={28} />}
        title="تعذّر تحميل اللوحة"
        desc="قد تحتاج لاختيار مؤسسة من الشريط العلوي أولاً (لحسابات مدير المنصة)."
      />
    );
  }

  if (data.scope === 'platform') return <SuperAdminHome data={data} />;
  if (user?.role === 'STUDENT') return <StudentHome data={data} name={user.fullName} />;
  if (user?.role === 'PARENT') return <ParentHome data={data} name={user.fullName} />;
  if (user?.role === 'TEACHER' || user?.role === 'TEACHING_ASSISTANT') return <TeacherHome data={data} name={user.fullName} institution={institution} />;
  return <InstitutionHome data={data} name={user?.fullName || ''} />;
}

/* ---------------- Super Admin ---------------- */

function SuperAdminHome({ data }: { data: DashboardStats }) {
  const institutions: DashboardStats[] = data.institutions || [];
  return (
    <div className="animate-fade-up">
      <PageHeader
        title="لوحة المنصة العامة"
        subtitle="نظرة شاملة على كل المؤسسات الشريكة في CHILMS"
        actions={
          <Link to="/app/institutions">
            <Button>
              <Building2 size={17} />
              إدارة المؤسسات
            </Button>
          </Link>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={<Building2 size={20} />} label="إجمالي المؤسسات" value={num(data.institutionsTotal)} hint={`${num(data.institutionsActive)} نشطة · ${num(data.institutionsTrial)} تجريبية`} />
        <StatCard icon={<Users size={20} />} label="مستخدمو المنصة" value={num(data.usersTotal)} hint="عبر كل المؤسسات" color="#065f46" />
        <StatCard icon={<GraduationCap size={20} />} label="الكورسات المنشورة" value={num(data.coursesTotal)} color="#b45309" />
        <StatCard icon={<Sparkles size={20} />} label="نموذج المنتج" value="SaaS" hint="تسجيل ذاتي + إدارة مركزية" color="#1e40af" />
      </div>

      <Card className="mt-6 overflow-hidden">
        <div className="flex items-center justify-between border-b border-primary/10 px-5 py-4 dark:border-white/10">
          <h2 className="font-extrabold text-ink dark:text-white">المؤسسات الشريكة</h2>
          <Link to="/app/institutions" className="inline-flex items-center gap-1 text-[13px] font-bold text-primary hover:underline dark:text-accent">
            عرض الكل <ChevronLeft size={15} />
          </Link>
        </div>
        <div className="divide-y divide-primary/[0.07] dark:divide-white/[0.06]">
          {institutions.map((inst) => (
            <Link key={inst.id} to="/app/institutions" className="flex flex-wrap items-center gap-4 px-5 py-4 transition hover:bg-primary/[0.03] dark:hover:bg-white/[0.03]">
              <span
                className="flex h-11 w-11 items-center justify-center rounded-xl text-lg font-extrabold text-white"
                style={{ background: `linear-gradient(135deg, ${inst.theme?.primary || '#7a1b3d'}, ${inst.theme?.primaryDark || '#4e0f27'})` }}
              >
                {inst.nameAr?.trim()?.[0] || '؟'}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold text-ink dark:text-white">{inst.nameAr}</p>
                <p className="text-xs text-ink/50 dark:text-white/50" dir="ltr">
                  {inst.slug} · {INSTITUTION_TYPE_LABELS[inst.type] || inst.type}
                </p>
              </div>
              <Badge color={inst.status === 'active' ? '#059669' : inst.status === 'trial' ? '#b45309' : '#dc2626'}>
                {inst.status === 'active' ? 'نشطة' : inst.status === 'trial' ? 'تجريبية' : 'موقوفة'}
              </Badge>
              <span className="num text-[13px] text-ink/60 dark:text-white/60">
                {num(inst.users)} مستخدم · {num(inst.courses)} كورس
              </span>
            </Link>
          ))}
          {!institutions.length && <p className="px-5 py-8 text-center text-sm text-ink/50">لا توجد مؤسسات بعد.</p>}
        </div>
      </Card>
    </div>
  );
}

/* ---------------- Institution (Admin / Manager) ---------------- */

function InstitutionHome({ data, name }: { data: DashboardStats; name: string }) {
  const inst = data.institution;
  const enrollments: DashboardStats[] = data.enrollmentsPerCourse || [];
  const maxEnroll = Math.max(1, ...enrollments.map((e) => e.enrolledCount || 0));
  const isNew =
    (data.usersTotal || 0) <= 2 && (data.coursesTotal || 0) === 0;

  return (
    <div className="animate-fade-up">
      {/* Welcome banner */}
      <div
        className="relative mb-6 overflow-hidden rounded-3xl p-6 text-white sm:p-8"
        style={{ background: `linear-gradient(120deg, ${inst?.theme?.primaryDark || '#4e0f27'}, ${inst?.theme?.primary || '#7a1b3d'} 55%, #93335a)` }}
      >
        <div className="pointer-events-none absolute -left-16 -top-20 h-64 w-64 rounded-full bg-accent/25 blur-3xl" aria-hidden />
        <p className="text-[13px] font-semibold text-white/70" dir="ltr">{inst?.slug?.toUpperCase()} · {INSTITUTION_TYPE_LABELS[inst?.type] || ''}</p>
        <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">
          أهلاً {name.replace(/^(د\.|د |م\.)\s*/, '')}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-7 text-white/75">
          {inst?.nameAr} — هذه لوحة مؤسستك: الطلاب والمدرسون والكورسات والواجبات قيد المتابعة في مكان واحد.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link to="/app/users"><Button variant="accent"><Users size={16} /> إدارة المستخدمين</Button></Link>
          <Link to="/app/structure"><Button variant="outline" className="!border-white/40 !bg-white/10 !text-white hover:!bg-white/20"><Sparkles size={16} /> الهيكل الأكاديمي</Button></Link>
        </div>
      </div>

      {isNew && (
        <Card className="mb-6 border-accent/40 bg-amber-50 p-5 dark:bg-amber-500/10">
          <h2 className="flex items-center gap-2 font-extrabold text-amber-800 dark:text-amber-200">
            <Sparkles size={18} /> خطوات إعداد مؤسستك
          </h2>
          <ol className="mt-3 list-decimal space-y-1.5 pe-5 text-sm leading-6 text-amber-900/80 dark:text-amber-100/80">
            <li>ابنِ <b>الهيكل الأكاديمي</b> المناسب لنوع مؤسستك من صفحة «الهيكل الأكاديمي».</li>
            <li>أضف <b>المستخدمين</b> (مدرسون، طلاب، معيدون…).</li>
            <li>أنشئ <b>الكورسات</b> وسجّل الطلاب، ثم ارفع الكتب والواجبات من المكتبة.</li>
          </ol>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={<Users size={20} />} label="الطلاب" value={num(data.studentsTotal)} hint={`${num(data.usersTotal)} مستخدم إجمالاً`} />
        <StatCard icon={<GraduationCap size={20} />} label="المدرسون والمعيدون" value={num(data.teachersTotal)} color="#065f46" />
        <StatCard icon={<BookOpen size={20} />} label="الكورسات" value={num(data.coursesTotal)} hint={`${num(data.booksTotal)} كتاب في المكتبة`} color="#b45309" />
        <StatCard icon={<FileCheck2 size={20} />} label="بانتظار التصحيح" value={num(data.pendingGrading)} hint={`${num(data.gradedCount)} تم تصحيحها`} color="#1e40af" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <Card className="p-5 lg:col-span-3">
          <h2 className="mb-4 flex items-center gap-2 font-extrabold text-ink dark:text-white">
            <TrendingUp size={18} className="text-primary dark:text-accent" /> التسجيلات حسب الكورس
          </h2>
          <div className="space-y-3.5">
            {enrollments.map((c, i) => (
              <div key={c.courseId}>
                <div className="mb-1.5 flex items-center justify-between gap-3 text-[13px]">
                  <span className="flex items-center gap-2 font-semibold text-ink/80 dark:text-white/80">
                    <span className="num rounded-md px-1.5 py-0.5 text-[11px] font-bold text-white" style={{ backgroundColor: c.accentColor || CHART_COLORS[i % CHART_COLORS.length] }} dir="ltr">
                      {c.code || '—'}
                    </span>
                    <span className="truncate">{c.titleAr}</span>
                  </span>
                  <span className="num font-bold text-ink/60 dark:text-white/60">{num(c.enrolledCount)} طالب</span>
                </div>
                <ProgressBar value={(c.enrolledCount / maxEnroll) * 100} color={c.accentColor || CHART_COLORS[i % CHART_COLORS.length]} />
              </div>
            ))}
            {!enrollments.length && <p className="py-6 text-center text-sm text-ink/45">لا توجد كورسات بعد — أنشئ أول كورس من صفحة الكورسات.</p>}
          </div>

          <h2 className="mb-3 mt-7 flex items-center gap-2 font-extrabold text-ink dark:text-white">
            <Clock size={18} className="text-accent" /> أقرب الاستحقاقات
          </h2>
          <div className="space-y-2">
            {(data.upcomingAssignments || []).map((a: DashboardStats) => (
              <Link key={a.id} to="/app/assignments" className="flex items-center gap-3 rounded-xl bg-primary/[0.04] px-3.5 py-2.5 transition hover:bg-primary/[0.08] dark:bg-white/[0.04]">
                <span className="h-8 w-1.5 rounded-full" style={{ backgroundColor: a.accentColor || '#7a1b3d' }} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold text-ink dark:text-white">{a.titleAr}</span>
                  <span className="text-xs text-ink/50 dark:text-white/50">{a.courseTitle}</span>
                </span>
                <Badge color={a.dueAt < Date.now() ? '#dc2626' : '#b45309'}>{dueLabel(a.dueAt)}</Badge>
              </Link>
            ))}
            {!(data.upcomingAssignments || []).length && <p className="text-sm text-ink/45">لا توجد واجبات قريبة.</p>}
          </div>
        </Card>

        <Card className="p-5 lg:col-span-2">
          <h2 className="mb-4 flex items-center gap-2 font-extrabold text-ink dark:text-white">
            <ClipboardList size={18} className="text-primary dark:text-accent" /> أحدث التسليمات
          </h2>
          <div className="space-y-3">
            {(data.recentSubmissions || []).map((s: DashboardStats) => (
              <div key={s.id} className="flex items-start gap-3">
                <Avatar name={s.studentName || '؟'} size={36} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-ink dark:text-white">{s.studentName}</p>
                  <p className="truncate text-xs text-ink/50 dark:text-white/50">{s.assignmentTitle} · {fmtDateTime(s.submittedAt)}</p>
                </div>
                {s.status === 'graded' ? (
                  <Badge color="#059669">مُصحح {s.score ?? ''}</Badge>
                ) : (
                  <Badge color="#b45309">بانتظار التصحيح</Badge>
                )}
              </div>
            ))}
            {!(data.recentSubmissions || []).length && <p className="py-4 text-center text-sm text-ink/45">لا توجد تسليمات بعد.</p>}
          </div>

          <Link to="/app/assignments" className="mt-5 inline-flex items-center gap-1.5 text-[13px] font-bold text-primary hover:underline dark:text-accent">
            الذهاب لصندوق التصحيح <ArrowLeft size={15} />
          </Link>
        </Card>
      </div>
    </div>
  );
}

/* ---------------- Teacher / TA ---------------- */

function TeacherHome({ data, name }: { data: DashboardStats; name: string; institution: unknown }) {
  const courses: DashboardStats[] = data.courses || [];
  return (
    <div className="animate-fade-up">
      <PageHeader
        title={`أهلاً، ${name}`}
        subtitle="كورساتك ومهام التصحيح المعلقة في لمحة واحدة"
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={<GraduationCap size={20} />} label="كورساتي" value={num(data.coursesTotal)} />
        <StatCard icon={<FileCheck2 size={20} />} label="بانتظار التصحيح" value={num(data.pendingGrading)} hint="تسليمات جديدة" color="#b45309" />
        <StatCard icon={<CheckCircle2 size={20} />} label="تم تصحيحها" value={num(data.gradedCount)} color="#065f46" />
        <StatCard icon={<BookOpen size={20} />} label="كتب بالمكتبة" value={num(data.booksTotal)} hint="محتوى المؤسسة" color="#1e40af" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-4 font-extrabold text-ink dark:text-white">كورساتي الحالية</h2>
          <div className="space-y-3">
            {courses.map((c) => (
              <Link key={c.id} to="/app/courses" className="flex items-center gap-3 rounded-xl bg-primary/[0.04] px-3.5 py-3 transition hover:bg-primary/[0.08] dark:bg-white/[0.04]">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl text-white" style={{ backgroundColor: c.accentColor || '#7a1b3d' }}>
                  <GraduationCap size={18} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold text-ink dark:text-white">{c.titleAr}</span>
                  <span className="num text-xs text-ink/50 dark:text-white/50" dir="ltr">{c.code}</span>
                </span>
                <Badge color="#7a1b3d">{num(c.enrolledCount)} طالب</Badge>
              </Link>
            ))}
            {!courses.length && <p className="py-4 text-center text-sm text-ink/45">لم تُسند لك كورسات بعد.</p>}
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="mb-4 font-extrabold text-ink dark:text-white">أحدث التسليمات</h2>
          <div className="space-y-3">
            {(data.recentSubmissions || []).map((s: DashboardStats) => (
              <div key={s.id} className="flex items-center gap-3">
                <Avatar name={s.studentName || '؟'} size={38} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-ink dark:text-white">{s.studentName}</p>
                  <p className="truncate text-xs text-ink/50 dark:text-white/50">{s.assignmentTitle} · {fmtDateTime(s.submittedAt)}</p>
                </div>
                {s.status === 'graded' ? <Badge color="#059669">مُصحح</Badge> : <Badge color="#b45309">جديد</Badge>}
              </div>
            ))}
            {!(data.recentSubmissions || []).length && <p className="py-4 text-center text-sm text-ink/45">لا توجد تسليمات حديثة.</p>}
          </div>
          <Link to="/app/assignments" className="mt-5 inline-flex items-center gap-1.5 text-[13px] font-bold text-primary hover:underline dark:text-accent">
            فتح صندوق التصحيح <ArrowLeft size={15} />
          </Link>
        </Card>
      </div>
    </div>
  );
}

/* ---------------- Student ---------------- */

function StudentHome({ data, name }: { data: DashboardStats; name: string }) {
  const summary = data.studentSummary || {};
  const pending: DashboardStats[] = data.pendingAssignments || [];
  const grades: DashboardStats[] = data.recentGrades || [];
  const courses: DashboardStats[] = data.courses || [];
  const lastRead = (() => {
    try {
      return JSON.parse(localStorage.getItem('chilms_last_read') || 'null');
    } catch {
      return null;
    }
  })();

  return (
    <div className="animate-fade-up">
      <PageHeader title={`صباح الخير يا ${name.split(' ')[0]}`} subtitle="تابع كورساتك وواجباتك ودرجاتك من مكان واحد" />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={<GraduationCap size={20} />} label="كورساتي" value={num(summary.coursesCount ?? courses.length)} />
        <StatCard icon={<ClipboardList size={20} />} label="واجبات لم تُسلّم" value={num(summary.pendingCount)} hint={(summary.overdueCount || 0) > 0 ? `${num(summary.overdueCount)} منها متأخر` : 'كل شيء تحت السيطرة'} color={(summary.overdueCount || 0) > 0 ? '#dc2626' : '#b45309'} />
        <StatCard icon={<Award size={20} />} label="المتوسط العام" value={summary.averagePercent ? `${summary.averagePercent}%` : '—'} hint={`${num(summary.gradedCount)} واجبات مُصححة`} color="#065f46" />
        <StatCard icon={<CheckCircle2 size={20} />} label="تسليماتي" value={num(summary.submittedCount)} color="#1e40af" />
      </div>

      {lastRead && (
        <Card className="mt-6 flex flex-wrap items-center gap-4 border-accent/30 bg-gradient-to-l from-amber-50 to-white p-5 dark:from-amber-500/10 dark:to-transparent">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent text-white">
            <BookOpen size={22} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-accent">تابع القراءة</p>
            <p className="truncate font-extrabold text-ink dark:text-white">{lastRead.bookTitle}</p>
            <p className="truncate text-[13px] text-ink/55 dark:text-white/55">{lastRead.chapterTitle}</p>
          </div>
          <Link to={`/app/library/${lastRead.bookId}/read?chapter=${lastRead.chapterId}`}>
            <Button variant="accent">أكمل القراءة</Button>
          </Link>
        </Card>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-4 flex items-center gap-2 font-extrabold text-ink dark:text-white">
            <Clock size={18} className="text-accent" /> واجبات بانتظارك
          </h2>
          <div className="space-y-2.5">
            {pending.map((a) => (
              <Link key={a.id} to="/app/assignments" className="flex items-center gap-3 rounded-xl bg-primary/[0.04] px-3.5 py-3 transition hover:bg-primary/[0.08] dark:bg-white/[0.04]">
                <span className="h-9 w-1.5 rounded-full" style={{ backgroundColor: a.accentColor || '#7a1b3d' }} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold text-ink dark:text-white">{a.titleAr}</span>
                  <span className="text-xs text-ink/50 dark:text-white/50">{a.courseTitle} · النهاية {num(a.maxScore)}</span>
                </span>
                <Badge color={a.dueAt < Date.now() ? '#dc2626' : '#b45309'}>{dueLabel(a.dueAt)}</Badge>
              </Link>
            ))}
            {!pending.length && (
              <p className="flex items-center gap-2 py-4 text-sm font-semibold text-success">
                <CheckCircle2 size={17} /> رائع! لا توجد واجبات معلقة.
              </p>
            )}
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="mb-4 flex items-center gap-2 font-extrabold text-ink dark:text-white">
            <Award size={18} className="text-success" /> آخر الدرجات
          </h2>
          <div className="space-y-3">
            {grades.map((g) => {
              const pct = g.maxScore ? Math.round((g.score / g.maxScore) * 100) : 0;
              return (
                <div key={g.id}>
                  <div className="mb-1 flex items-center justify-between text-[13px]">
                    <span className="font-bold text-ink dark:text-white">{g.assignmentTitle}</span>
                    <span className="num font-extrabold text-primary dark:text-accent">
                      {g.score} / {g.maxScore} · {pct}%
                    </span>
                  </div>
                  <ProgressBar value={pct} color="#059669" />
                  <p className="mt-1 truncate text-xs text-ink/45 dark:text-white/45">{g.courseTitle}</p>
                </div>
              );
            })}
            {!grades.length && <p className="py-4 text-center text-sm text-ink/45">لا توجد درجات بعد — سلّم أول واجب.</p>}
          </div>
        </Card>
      </div>
    </div>
  );
}

/* ---------------- Parent ---------------- */

function ParentHome({ data, name }: { data: DashboardStats; name: string }) {
  const children: DashboardStats[] = data.children || [];
  return (
    <div className="animate-fade-up">
      <PageHeader title={`أهلاً ${name}`} subtitle="متابعة أكاديمية أبنائك: الدرجات والواجبات المعلقة" />
      {children.length ? (
        <div className="grid gap-4 md:grid-cols-2">
          {children.map((c) => (
            <Card key={c.student.id} className="p-5">
              <div className="mb-4 flex items-center gap-3">
                <Avatar name={c.student.fullName} size={48} />
                <div>
                  <h2 className="font-extrabold text-ink dark:text-white">{c.student.fullName}</h2>
                  <p className="num text-xs text-ink/50 dark:text-white/50" dir="ltr">{c.student.code || c.student.email}</p>
                </div>
                {c.averagePercent > 0 && (
                  <span className="ms-auto text-center">
                    <span className="num block text-2xl font-extrabold text-success">{c.averagePercent}%</span>
                    <span className="text-[11px] text-ink/45 dark:text-white/45">المتوسط</span>
                  </span>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-[13px]">
                <div className="rounded-xl bg-primary/[0.05] py-2.5 dark:bg-white/[0.05]">
                  <p className="num text-base font-extrabold text-ink dark:text-white">{num(c.coursesCount)}</p>
                  <p className="text-ink/50 dark:text-white/50">كورس</p>
                </div>
                <div className="rounded-xl bg-primary/[0.05] py-2.5 dark:bg-white/[0.05]">
                  <p className="num text-base font-extrabold text-ink dark:text-white">{num(c.submittedCount)}</p>
                  <p className="text-ink/50 dark:text-white/50">تسليم</p>
                </div>
                <div className="rounded-xl bg-primary/[0.05] py-2.5 dark:bg-white/[0.05]">
                  <p className="num text-base font-extrabold text-ink dark:text-white">{num(c.pendingCount)}</p>
                  <p className="text-ink/50 dark:text-white/50">معلق</p>
                </div>
              </div>
              {c.overdueCount > 0 && (
                <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-[13px] font-semibold text-red-700 dark:bg-red-500/10 dark:text-red-300">
                  تنبيه: توجد {num(c.overdueCount)} واجبات متأخرة لم تُسلّم بعد.
                </p>
              )}
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState icon={<Users size={28} />} title="لا يوجد أبناء مرتبطون بحسابك بعد" desc="تواصل مع إدارة المؤسسة لربط حسابك بأبنائك الطلاب." />
      )}
      <div className="mt-6">
        <Link to="/app/grades">
          <Button variant="outline">فتح صفحة متابعة الأبناء التفصيلية</Button>
        </Link>
      </div>
    </div>
  );
}
