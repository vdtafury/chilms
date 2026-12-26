import { BarChart3, BookOpen, FileCheck2, GraduationCap, Users } from 'lucide-react';
import { api, num } from '../api';
import { useAuth } from '../auth/AuthContext';
import {
  Badge,
  Card,
  EmptyState,
  LoadingCenter,
  PageHeader,
  ProgressBar,
  ROLE_LABELS,
  StatCard,
  useAsync,
} from '../components/ui';
import type { Role } from '../types';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Stats = any;

export default function ReportsPage() {
  const { user } = useAuth();
  const { data, loading } = useAsync<Stats>(() => api('/dashboard/stats'));

  if (['PLATFORM_SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ACADEMIC_MANAGER'].includes(user?.role || '') === false) {
    return <EmptyState icon={<BarChart3 size={28} />} title="التقارير متاحة للإدارة الأكاديمية" desc="مدير المؤسسة والمدير الأكاديمي يمكنهما الاطلاع على تحليلات مؤسستهم من هنا." />;
  }
  if (loading) return <LoadingCenter text="جارٍ تجهيز التحليلات…" />;
  if (!data) return null;

  const byRole: Array<[string, number]> = (Object.entries(data.usersByRole || {}) as Array<[string, number]>).sort(
    (a, b) => b[1] - a[1],
  );
  const maxRole = Math.max(1, ...byRole.map(([, v]) => v));
  const enrollments: any[] = data.enrollmentsPerCourse || [];
  const maxEnroll = Math.max(1, ...enrollments.map((e) => e.enrolledCount || 0));
  const gradingPct = data.submissionsTotal
    ? Math.round((data.gradedCount / data.submissionsTotal) * 100)
    : 0;

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="التقارير والتحليلات"
        subtitle={`تحليلات ${data.institution?.nameAr || 'المؤسسة'} — تتحدث لحظياً مع كل نشاط جديد`}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={<Users size={20} />} label="إجمالي المستخدمين" value={num(data.usersTotal)} hint={`${num(data.studentsTotal)} طالب`} />
        <StatCard icon={<GraduationCap size={20} />} label="الكورسات النشطة" value={num(data.coursesTotal)} color="#065f46" />
        <StatCard icon={<FileCheck2 size={20} />} label="نسبة اكتمال التصحيح" value={`${gradingPct}%`} hint={`${num(data.gradedCount)} من ${num(data.submissionsTotal)} تسليم`} color="#b45309" />
        <StatCard icon={<BookOpen size={20} />} label="كتب المكتبة" value={num(data.booksTotal)} color="#1e40af" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-4 font-extrabold text-ink dark:text-white">المستخدمون حسب الدور</h2>
          <ProgressBar value={gradingPct} color="#059669" className="mb-1 hidden" />
          <div className="space-y-3.5">
            {byRole.map(([role, count], i) => (
              <div key={role}>
                <div className="mb-1.5 flex items-center justify-between text-[13px]">
                  <span className="font-bold text-ink dark:text-white">
                    {ROLE_LABELS[role as Role] || role}
                  </span>
                  <span className="num font-extrabold text-primary dark:text-accent">{num(count)}</span>
                </div>
                <ProgressBar value={(count / maxRole) * 100} color={['#7a1b3d', '#f48e06', '#00c451', '#d80089', '#1e40af', '#059669'][i % 6]} />
              </div>
            ))}
            {!byRole.length && <p className="py-6 text-center text-sm text-ink/45">لا توجد بيانات مستخدمين بعد.</p>}
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="mb-4 font-extrabold text-ink dark:text-white">التسجيلات حسب الكورس</h2>
          <div className="space-y-3.5">
            {enrollments.map((c) => (
              <div key={c.courseId}>
                <div className="mb-1.5 flex items-center justify-between gap-3 text-[13px]">
                  <span className="flex items-center gap-2 font-bold text-ink dark:text-white">
                    <span className="num rounded-md px-1.5 py-0.5 text-[11px] font-bold text-white" style={{ backgroundColor: c.accentColor || '#7a1b3d' }} dir="ltr">{c.code || '—'}</span>
                    <span className="truncate">{c.titleAr}</span>
                  </span>
                  <span className="num font-extrabold text-ink/55 dark:text-white/55">{num(c.enrolledCount)}</span>
                </div>
                <ProgressBar value={(c.enrolledCount / maxEnroll) * 100} color={c.accentColor || '#7a1b3d'} />
              </div>
            ))}
            {!enrollments.length && <p className="py-6 text-center text-sm text-ink/45">لا توجد كورسات بعد.</p>}
          </div>
        </Card>
      </div>

      <Card className="mt-6 p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-extrabold text-ink dark:text-white">حالة التسليمات والتصحيح</h2>
          <div className="flex gap-2">
            <Badge color="#059669">مُصححة: {num(data.gradedCount)}</Badge>
            <Badge color="#b45309">قيد الانتظار: {num(data.pendingGrading)}</Badge>
          </div>
        </div>
        <div className="flex h-4 overflow-hidden rounded-full bg-primary/10 dark:bg-white/10" dir="ltr">
          <span className="h-full bg-success transition-all duration-700" style={{ width: `${gradingPct}%` }} />
          <span className="h-full bg-accent transition-all duration-700" style={{ width: `${100 - gradingPct}%` }} />
        </div>
        <p className="mt-3 text-[13px] leading-6 text-ink/55 dark:text-white/55">
          تم تصحيح <b className="num text-success">{gradingPct}%</b> من إجمالي التسليمات. أي تسليم جديد من الطلاب
          يصل فوراً إلى صندوق تصحيح المدرس مع إشعار، ويظهر هنا أثره مباشرة.
        </p>
      </Card>
    </div>
  );
}
