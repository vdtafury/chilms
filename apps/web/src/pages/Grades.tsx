import { Award, CheckCircle2, Clock, GraduationCap } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api, fmtDateTime, num } from '../api';
import { useAuth } from '../auth/AuthContext';
import {
  Avatar,
  Badge,
  Card,
  EmptyState,
  LoadingCenter,
  PageHeader,
  ProgressBar,
  Select,
  StatCard,
  useAsync,
} from '../components/ui';
import type { User } from '../types';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Overview = any;

export default function GradesPage() {
  const { user } = useAuth();
  const isParent = user?.role === 'PARENT';

  const { data: stats } = useAsync<any>(() => api('/dashboard/stats'), [user?.id]);
  const children: User[] = (stats?.children || []).map((c: any) => c.student);
  const [childId, setChildId] = useState<number | null>(null);

  useEffect(() => {
    if (isParent && !childId && children.length) setChildId(children[0].id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stats]);

  const targetId = isParent ? childId : user?.id;
  const { data, loading } = useAsync<Overview>(
    () => (targetId ? api(`/dashboard/students/${targetId}/overview`) : Promise.resolve(null)),
    [targetId],
  );

  if (!isParent && user?.role !== 'STUDENT') {
    return <EmptyState icon={<Award size={28} />} title="هذه الصفحة للطلاب وأولياء الأمور" desc="الطلاب يرون درجاتهم هنا، وأولياء الأمور يتابعون درجات أبنائهم." />;
  }
  if (loading || (isParent && !data)) return <LoadingCenter text="جارٍ تحميل الدرجات…" />;

  const summary = data?.summary || {};
  const assignments: any[] = data?.assignments || [];
  const courses: any[] = data?.courses || [];
  const gradedCount = assignments.filter((a) => a.submission?.status === 'graded').length;

  // per-course averages for the chart
  const perCourse = courses.map((c) => {
    const graded = assignments.filter((a) => a.courseId === c.id && a.submission?.status === 'graded');
    const pcts = graded.map((a) => (a.submission.score / a.maxScore) * 100);
    const avg = pcts.length ? Math.round((pcts.reduce((x: number, y: number) => x + y, 0) / pcts.length) * 10) / 10 : 0;
    return { ...c, avg, graded: graded.length };
  });

  return (
    <div className="animate-fade-up">
      <PageHeader
        title={isParent ? 'متابعة الأبناء' : 'درجاتي'}
        subtitle={isParent ? 'تقدم أبنائك الأكاديمي: الدرجات والواجبات المعلقة' : 'كل واجباتك ودرجاتك وملاحظات المدرسين في مكان واحد'}
        actions={
          isParent && children.length > 1 ? (
            <Select value={childId ? String(childId) : ''} onChange={(e) => setChildId(Number(e.target.value))} className="w-56">
              {children.map((c) => (
                <option key={c.id} value={c.id}>{c.fullName}</option>
              ))}
            </Select>
          ) : undefined
        }
      />

      {isParent && data?.student && (
        <Card className="mb-5 flex items-center gap-3 p-4">
          <Avatar name={data.student.fullName} size={46} />
          <div>
            <p className="font-extrabold text-ink dark:text-white">{data.student.fullName}</p>
            <p className="num text-xs text-ink/50" dir="ltr">{data.student.code || data.student.email}</p>
          </div>
          <Badge color="#7a3aed">ابنك / ابنتك</Badge>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={<Award size={20} />} label="المتوسط العام" value={summary.averagePercent ? `${summary.averagePercent}%` : '—'} hint="من الواجبات المُصححة" color="#059669" />
        <StatCard icon={<GraduationCap size={20} />} label="الكورسات" value={num(summary.coursesCount ?? courses.length)} />
        <StatCard icon={<CheckCircle2 size={20} />} label="مُصححة" value={num(gradedCount)} hint={`من ${num(assignments.length)} واجب`} color="#1e40af" />
        <StatCard icon={<Clock size={20} />} label="لم تُسلّم" value={num(summary.pendingCount)} hint={(summary.overdueCount || 0) > 0 ? `${num(summary.overdueCount)} متأخرة` : 'لا تأخير'} color={(summary.overdueCount || 0) > 0 ? '#dc2626' : '#b45309'} />
      </div>

      {perCourse.some((c) => c.avg > 0) && (
        <Card className="mt-6 p-5">
          <h2 className="mb-4 font-extrabold text-ink dark:text-white">المتوسط حسب الكورس</h2>
          <div className="space-y-3.5">
            {perCourse.filter((c) => c.graded > 0).map((c) => (
              <div key={c.id}>
                <div className="mb-1.5 flex items-center justify-between text-[13px]">
                  <span className="font-bold text-ink dark:text-white">{c.titleAr}</span>
                  <span className="num font-extrabold" style={{ color: c.accentColor || '#7a1b3d' }}>{c.avg}%</span>
                </div>
                <ProgressBar value={c.avg} color={c.accentColor || '#7a1b3d'} />
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card className="mt-6 overflow-hidden">
        <h2 className="border-b border-primary/10 px-5 py-4 font-extrabold text-ink dark:border-white/10 dark:text-white">
          كل الواجبات والدرجات
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-b border-primary/10 bg-primary/[0.04] text-right text-[12px] font-bold text-ink/55 dark:border-white/10 dark:bg-white/[0.04] dark:text-white/55">
                <th className="px-5 py-3">الواجب</th>
                <th className="px-4 py-3">الكورس</th>
                <th className="px-4 py-3">الاستحقاق</th>
                <th className="px-4 py-3">الحالة</th>
                <th className="px-4 py-3">الدرجة</th>
                <th className="px-4 py-3">ملاحظة المدرّس</th>
              </tr>
            </thead>
            <tbody>
              {assignments.map((a) => {
                const sub = a.submission;
                const pct = sub?.status === 'graded' && a.maxScore ? Math.round((sub.score / a.maxScore) * 100) : 0;
                return (
                  <tr key={a.id} className="border-b border-primary/[0.06] last:border-0 hover:bg-primary/[0.03] dark:border-white/[0.06]">
                    <td className="px-5 py-3.5 font-bold text-ink dark:text-white">{a.titleAr}</td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: a.accentColor || '#7a1b3d' }} />
                        {a.courseTitle}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-ink/55 dark:text-white/55">{fmtDateTime(a.dueAt)}</td>
                    <td className="px-4 py-3.5">
                      {!sub ? (
                        <Badge color={a.dueAt < Date.now() ? '#dc2626' : '#b45309'}>{a.dueAt < Date.now() ? 'متأخر — لم يُسلّم' : 'لم يُسلّم بعد'}</Badge>
                      ) : sub.status === 'graded' ? (
                        <Badge color="#059669">مُصحح</Badge>
                      ) : (
                        <Badge color="#1e40af">قيد التصحيح</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      {sub?.status === 'graded' ? (
                        <span className="flex items-center gap-2">
                          <span className="num font-extrabold text-ink dark:text-white">{sub.score} / {num(a.maxScore)}</span>
                          <span className="num rounded-md bg-emerald-50 px-1.5 py-0.5 text-[11px] font-bold text-success dark:bg-emerald-500/10">{pct}%</span>
                        </span>
                      ) : (
                        <span className="text-ink/35">—</span>
                      )}
                    </td>
                    <td className="max-w-[240px] truncate px-4 py-3.5 text-ink/55 dark:text-white/55" title={sub?.feedback || undefined}>
                      {sub?.feedback || '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!assignments.length && (
            <p className="px-5 py-10 text-center text-sm text-ink/45">لا توجد واجبات مسجلة بعد.</p>
          )}
        </div>
      </Card>
    </div>
  );
}
