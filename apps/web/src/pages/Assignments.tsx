import {
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  FileText,
  Inbox,
  Paperclip,
  Pencil,
  Plus,
  Send,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { api, dueLabel, fmtDateTime, num } from '../api';
import { useAuth } from '../auth/AuthContext';
import {
  Avatar,
  Badge,
  Button,
  Card,
  ConfirmModal,
  EmptyState,
  Field,
  Input,
  LoadingCenter,
  Modal,
  PageHeader,
  ProgressBar,
  Select,
  Textarea,
  useAsync,
  useToast,
} from '../components/ui';
import type { Assignment, Course, Submission } from '../types';

type PendingItem = Submission & {
  assignmentTitle: string;
  assignmentId: number;
  courseTitle: string;
  maxScore: number;
};

const emptyForm = { courseId: '', titleAr: '', description: '', dueLocal: '', maxScore: '100' };

function toLocalInput(d: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function AssignmentsPage() {
  const { user } = useAuth();
  const toast = useToast();
  const isStudent = user?.role === 'STUDENT';
  const isTeacherSide = !isStudent; // teachers, TAs, admins, managers

  const { data, loading, reload } = useAsync<Assignment[]>(() => api('/assignments'));
  const { data: myCourses } = useAsync<Course[]>(() => api('/courses'));
  const { data: inbox, reload: reloadInbox } = useAsync<PendingItem[]>(
    () => (isStudent ? Promise.resolve([]) : api('/assignments/inbox/pending')),
    [user?.role],
  );

  const [tab, setTab] = useState<'assignments' | 'inbox' | 'submitted'>('assignments');
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const [selected, setSelected] = useState<Assignment | null>(null);
  const [selectedSubs, setSelectedSubs] = useState<Submission[]>([]);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [grades, setGrades] = useState<Record<number, { score: string; feedback: string }>>({});
  const [toDelete, setToDelete] = useState<Assignment | null>(null);

  // student submit modal
  const [submitFor, setSubmitFor] = useState<Assignment | null>(null);
  const [submitForm, setSubmitForm] = useState({ content: '', fileName: '' });
  const [submitting, setSubmitting] = useState(false);

  const assignments = data || [];
  const courses = myCourses || [];
  const pending = inbox || [];

  const studentGroups = useMemo(() => {
    const required = assignments.filter((a) => !a.mySubmission);
    const done = assignments.filter((a) => a.mySubmission);
    return { required, done };
  }, [assignments]);

  const create = async () => {
    setSaving(true);
    try {
      await api('/assignments', {
        method: 'POST',
        body: {
          courseId: Number(form.courseId),
          titleAr: form.titleAr,
          description: form.description,
          dueAt: new Date(form.dueLocal).getTime(),
          maxScore: Number(form.maxScore) || 100,
        },
      });
      toast('تم نشر الواجب وإشعار الطلاب');
      setCreateOpen(false);
      setForm(emptyForm);
      await reload();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'حدث خطأ', 'error');
    } finally {
      setSaving(false);
    }
  };

  const openDetail = async (a: Assignment) => {
    setSelected(a);
    setLoadingDetail(true);
    try {
      const full = await api<Assignment>(`/assignments/${a.id}`);
      setSelected(full);
      setSelectedSubs(full.submissions || []);
      const g: Record<number, { score: string; feedback: string }> = {};
      (full.submissions || []).forEach((s) => {
        g[s.id] = { score: s.score != null ? String(s.score) : '', feedback: s.feedback || '' };
      });
      setGrades(g);
    } catch (e) {
      toast(e instanceof Error ? e.message : 'حدث خطأ', 'error');
    } finally {
      setLoadingDetail(false);
    }
  };

  const grade = async (subId: number, maxScore: number) => {
    const g = grades[subId];
    const score = Number(g?.score);
    if (!Number.isFinite(score) || score < 0 || score > maxScore) {
      toast(`الدرجة يجب أن تكون بين 0 و ${maxScore}`, 'error');
      return;
    }
    try {
      await api(`/assignments/${selected!.id}/submissions/${subId}/grade`, {
        method: 'POST',
        body: { score, feedback: g.feedback || '' },
      });
      toast('تم حفظ الدرجة وإشعار الطالب');
      await openDetail(selected!);
      await reload();
      await reloadInbox();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'حدث خطأ', 'error');
    }
  };

  const doDeleteAssignment = async () => {
    if (!toDelete) return;
    try {
      await api(`/assignments/${toDelete.id}`, { method: 'DELETE' });
      toast('تم حذف الواجب');
      setToDelete(null);
      await reload();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'حدث خطأ', 'error');
    }
  };

  const openSubmit = (a: Assignment) => {
    setSubmitFor(a);
    setSubmitForm({
      content: a.mySubmission?.content || '',
      fileName: a.mySubmission?.fileName || '',
    });
  };

  const submitAssignment = async () => {
    if (!submitFor) return;
    setSubmitting(true);
    try {
      await api(`/assignments/${submitFor.id}/submissions`, { method: 'POST', body: submitForm });
      toast(submitFor.mySubmission ? 'تم تحديث تسليمك' : 'تم تسليم الواجب بنجاح');
      setSubmitFor(null);
      await reload();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'حدث خطأ', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingCenter />;

  const now = Date.now();
  const sortedAssignments = [...assignments].sort((a, b) => a.dueAt - b.dueAt);

  return (
    <div className="animate-fade-up">
      <PageHeader
        title={isStudent ? 'واجباتي' : 'الواجبات والتصحيح'}
        subtitle={
          isStudent
            ? 'سلّم واجباتك وتابع درجاتك وملاحظات المدرسين'
            : 'أنشئ الواجبات من كورساتك وصحّح التسليمات من صندوق واحد'
        }
        actions={
          isTeacherSide && (
            <Button onClick={() => {
              setForm({ ...emptyForm, courseId: courses[0] ? String(courses[0].id) : '', dueLocal: toLocalInput(new Date(Date.now() + 7 * 86400000)) });
              setCreateOpen(true);
            }}>
              <Plus size={17} /> واجب جديد
            </Button>
          )
        }
      />

      {/* Tabs */}
      <div className="mb-5 flex flex-wrap gap-2">
        <TabButton active={tab === 'assignments'} onClick={() => setTab('assignments')} icon={<ClipboardList size={15} />}>
          {isStudent ? 'المطلوبة' : 'كل الواجبات'}
          <span className="num ms-1 opacity-75">({num(assignments.length)})</span>
        </TabButton>
        {isStudent ? (
          <TabButton active={tab === 'submitted'} onClick={() => setTab('submitted')} icon={<CheckCircle2 size={15} />}>
            المسلّمة والدرجات
            <span className="num ms-1 opacity-75">({num(studentGroups.done.length)})</span>
          </TabButton>
        ) : (
          <TabButton active={tab === 'inbox'} onClick={() => setTab('inbox')} icon={<Inbox size={15} />}>
            صندوق التصحيح
            {pending.length > 0 && (
              <span className="num ms-1.5 rounded-full bg-red-500 px-2 py-0.5 text-[11px] font-bold text-white">{num(pending.length)}</span>
            )}
          </TabButton>
        )}
      </div>

      {/* ============ TEACHER SIDE ============ */}
      {isTeacherSide && tab === 'assignments' && (
        <div className="space-y-3">
          {sortedAssignments.map((a) => {
            const overdue = a.dueAt < now;
            const pct = a.enrolledCount ? Math.round((a.submissionsCount || 0) / a.enrolledCount * 100) : 0;
            return (
              <Card key={a.id} className="flex flex-wrap items-center gap-4 p-4 sm:p-5">
                <span className="h-12 w-1.5 rounded-full" style={{ backgroundColor: a.accentColor || '#7a1b3d' }} />
                <div className="min-w-0 flex-1 basis-56">
                  <p className="truncate font-extrabold text-ink dark:text-white">{a.titleAr}</p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-ink/50 dark:text-white/50">
                    <span className="font-semibold" style={{ color: a.accentColor }}>{a.courseTitle}</span>
                    <span>· الاستحقاق {fmtDateTime(a.dueAt)}</span>
                    <span className="num">· النهاية {num(a.maxScore)}</span>
                  </p>
                  <div className="mt-2.5 flex max-w-sm items-center gap-2">
                    <ProgressBar value={pct} color={a.accentColor || '#7a1b3d'} className="flex-1" />
                    <span className="num shrink-0 text-xs font-bold text-ink/55 dark:text-white/55">
                      {num(a.submissionsCount || 0)}/{num(a.enrolledCount || 0)} تسليم
                    </span>
                  </div>
                </div>
                <Badge color={overdue ? '#dc2626' : '#b45309'}>{dueLabel(a.dueAt)}</Badge>
                <span className="num rounded-xl bg-primary/[0.06] px-3 py-2 text-xs font-bold text-primary dark:bg-white/[0.06] dark:text-accent">
                  مُصحح {num(a.gradedCount || 0)}
                </span>
                <div className="flex gap-1.5">
                  <Button onClick={() => void openDetail(a)} className="px-3.5">
                    التسليمات والتصحيح
                  </Button>
                  <button onClick={() => setToDelete(a)} className="flex h-10 w-10 items-center justify-center rounded-xl text-red-500 ring-1 ring-red-200 transition hover:bg-red-50 dark:ring-red-500/30 dark:hover:bg-red-500/10" aria-label="حذف الواجب">
                    <Trash2 size={16} />
                  </button>
                </div>
              </Card>
            );
          })}
          {!assignments.length && (
            <EmptyState icon={<ClipboardList size={28} />} title="لا توجد واجبات بعد" desc="أنشئ أول واجب من أحد كورساتك — سيصل الطلاب إشعار فوري." />
          )}
        </div>
      )}

      {isTeacherSide && tab === 'inbox' && (
        <div className="space-y-3">
          {pending.map((p) => (
            <Card key={p.id} className="flex flex-wrap items-center gap-4 p-4 sm:p-5">
              <Avatar name={p.student?.fullName || '؟'} size={44} />
              <div className="min-w-0 flex-1 basis-56">
                <p className="truncate font-extrabold text-ink dark:text-white">{p.student?.fullName}</p>
                <p className="truncate text-xs text-ink/50 dark:text-white/50">
                  {p.assignmentTitle} · {p.courseTitle}
                </p>
                <p className="mt-0.5 text-[11px] text-ink/40">سلّم في {fmtDateTime(p.submittedAt)}{p.fileName ? ` · ${p.fileName}` : ''}</p>
              </div>
              <Badge color="#b45309">بانتظار التصحيح</Badge>
              <Button onClick={() => {
                const found = assignments.find((a) => a.id === p.assignmentId);
                if (found) void openDetail(found);
              }}>
                <Pencil size={15} /> تصحيح الآن
              </Button>
            </Card>
          ))}
          {!pending.length && (
            <EmptyState icon={<CheckCircle2 size={28} />} title="صندوق التصحيح فارغ" desc="رائع! لا توجد تسليمات بانتظار التصحيح حالياً." />
          )}
        </div>
      )}

      {/* ============ STUDENT SIDE ============ */}
      {isStudent && tab === 'assignments' && (
        <div className="space-y-3">
          {studentGroups.required.map((a) => {
            const overdue = a.dueAt < now;
            return (
              <Card key={a.id} className="flex flex-wrap items-center gap-4 p-4 sm:p-5">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl text-white" style={{ backgroundColor: a.accentColor || '#7a1b3d' }}>
                  <FileText size={21} />
                </span>
                <div className="min-w-0 flex-1 basis-56">
                  <p className="truncate font-extrabold text-ink dark:text-white">{a.titleAr}</p>
                  <p className="mt-0.5 truncate text-xs text-ink/50 dark:text-white/50">{a.courseTitle} · الاستحقاق {fmtDateTime(a.dueAt)}</p>
                  {a.description && <p className="mt-1 line-clamp-1 text-[13px] text-ink/55 dark:text-white/55">{a.description}</p>}
                </div>
                <Badge color={overdue ? '#dc2626' : '#b45309'}>
                  <CalendarClock size={13} /> {dueLabel(a.dueAt)}
                </Badge>
                <span className="num rounded-xl bg-primary/[0.06] px-3 py-2 text-xs font-bold text-primary dark:bg-white/[0.06] dark:text-accent">
                  الدرجة من {num(a.maxScore)}
                </span>
                <Button variant="accent" onClick={() => openSubmit(a)}>
                  <Send size={15} /> تسليم
                </Button>
              </Card>
            );
          })}
          {!studentGroups.required.length && (
            <EmptyState icon={<CheckCircle2 size={28} />} title="أنجزت كل الواجبات المطلوبة" desc="لا توجد واجبات معلقة — تابع درجاتك من تبويب «المسلّمة والدرجات»." />
          )}
        </div>
      )}

      {isStudent && tab === 'submitted' && (
        <div className="space-y-3">
          {studentGroups.done.map((a) => {
            const sub = a.mySubmission!;
            return (
              <Card key={a.id} className="flex flex-wrap items-center gap-4 p-4 sm:p-5">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-success text-white">
                  <CheckCircle2 size={21} />
                </span>
                <div className="min-w-0 flex-1 basis-56">
                  <p className="truncate font-extrabold text-ink dark:text-white">{a.titleAr}</p>
                  <p className="mt-0.5 truncate text-xs text-ink/50 dark:text-white/50">
                    {a.courseTitle} · سُلّم {fmtDateTime(sub.submittedAt)}
                    {sub.fileName ? ` · ${sub.fileName}` : ''}
                  </p>
                  {sub.status === 'graded' && sub.feedback && (
                    <p className="mt-1.5 rounded-lg bg-emerald-50 px-3 py-2 text-[13px] leading-6 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-200">
                      <b>ملاحظة المدرّس:</b> {sub.feedback}
                    </p>
                  )}
                </div>
                {sub.status === 'graded' ? (
                  <span className="num rounded-2xl bg-success px-4 py-2.5 text-center">
                    <span className="block text-lg font-extrabold leading-5 text-white">{sub.score}</span>
                    <span className="block text-[11px] text-white/80">من {num(a.maxScore)}</span>
                  </span>
                ) : (
                  <Badge color="#b45309">قيد التصحيح</Badge>
                )}
                {sub.status !== 'graded' && (
                  <Button variant="outline" onClick={() => openSubmit(a)}>تعديل التسليم</Button>
                )}
              </Card>
            );
          })}
          {!studentGroups.done.length && (
            <EmptyState icon={<Send size={28} />} title="لا توجد تسليمات بعد" desc="من تبويب «المطلوبة» يمكنك تسليم أول واجب." />
          )}
        </div>
      )}

      {/* Create assignment */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="واجب جديد"
        subtitle="سيتم إشعار كل الطلاب المسجلين في الكورس فوراً"
        footer={
          <>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>إلغاء</Button>
            <Button onClick={() => void create()} disabled={saving || !form.courseId || !form.titleAr.trim() || !form.dueLocal}>
              {saving ? 'جارٍ النشر…' : 'نشر الواجب'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="الكورس *">
            <Select value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value })}>
              <option value="">اختر الكورس…</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>{c.titleAr} {c.code ? `(${c.code})` : ''}</option>
              ))}
            </Select>
            {!courses.length && <p className="mt-1 text-xs text-red-500">لا توجد كورسات متاحة لك — أنشئ كورساً أولاً أو انتظر إسناده.</p>}
          </Field>
          <Field label="عنوان الواجب *">
            <Input value={form.titleAr} onChange={(e) => setForm({ ...form, titleAr: e.target.value })} placeholder="مثال: الواجب الثالث — حلقات وفهارس" />
          </Field>
          <Field label="وصف وتعليمات الواجب">
            <Textarea rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="الموعد النهائي *">
              <Input type="datetime-local" dir="ltr" value={form.dueLocal} onChange={(e) => setForm({ ...form, dueLocal: e.target.value })} className="text-left" />
            </Field>
            <Field label="الدرجة النهائية (Max Score)">
              <Input type="number" min="1" dir="ltr" value={form.maxScore} onChange={(e) => setForm({ ...form, maxScore: e.target.value })} className="text-left" />
            </Field>
          </div>
        </div>
      </Modal>

      {/* Teacher: submissions & grading drawer */}
      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected?.titleAr || ''}
        subtitle={selected ? `${selected.courseTitle} · النهاية ${num(selected.maxScore)} · الاستحقاق ${fmtDateTime(selected.dueAt)}` : undefined}
        wide
        footer={selected ? <Button variant="outline" onClick={() => setSelected(null)}>إغلاق</Button> : undefined}
      >
        {loadingDetail ? (
          <LoadingCenter text="جارٍ تحميل التسليمات…" />
        ) : selected ? (
          <div className="space-y-4">
            {selected.description && (
              <p className="rounded-xl bg-primary/[0.04] px-4 py-3 text-sm leading-7 text-ink/70 dark:bg-white/[0.04] dark:text-white/70">
                {selected.description}
              </p>
            )}
            <p className="num text-[13px] font-bold text-ink/55 dark:text-white/55">
              {num(selectedSubs.length)} تسليم · {num(selectedSubs.filter((s) => s.status === 'graded').length)} مُصحح · بانتظار {num(selectedSubs.filter((s) => s.status === 'submitted').length)}
            </p>
            {selectedSubs.map((s) => {
              const g = grades[s.id] || { score: '', feedback: '' };
              const graded = s.status === 'graded';
              return (
                <Card key={s.id} className="p-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <Avatar name={s.student?.fullName || 'طالب'} size={40} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-bold text-ink dark:text-white">{s.student?.fullName}</p>
                      <p className="text-xs text-ink/45">سلّم في {fmtDateTime(s.submittedAt)}</p>
                    </div>
                    {graded ? (
                      <Badge color="#059669">مُصحح — {s.score} / {num(selected.maxScore)}</Badge>
                    ) : (
                      <Badge color="#b45309">بانتظار التصحيح</Badge>
                    )}
                  </div>
                  {s.content && (
                    <p className="mt-3 whitespace-pre-wrap rounded-xl bg-primary/[0.03] px-3.5 py-2.5 text-sm leading-7 text-ink/75 dark:bg-white/[0.04] dark:text-white/75">
                      {s.content}
                    </p>
                  )}
                  {s.fileName && (
                    /^https?:\/\//i.test(s.fileName.trim()) ? (
                      <a
                        href={s.fileName.trim()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-primary/[0.08] px-2.5 py-1 text-xs font-bold text-primary underline-offset-2 hover:underline dark:bg-white/[0.08] dark:text-accent"
                        dir="ltr"
                      >
                        <Paperclip size={13} /> {s.fileName.trim()}
                      </a>
                    ) : (
                      <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-primary/[0.06] px-2.5 py-1 text-xs font-bold text-primary dark:bg-white/[0.06] dark:text-accent" dir="ltr">
                        <Paperclip size={13} /> {s.fileName}
                      </p>
                    )
                  )}
                  <div className="mt-3 grid gap-2 sm:grid-cols-[130px_1fr_auto]">
                    <Input
                      type="number"
                      min="0"
                      max={selected.maxScore}
                      dir="ltr"
                      placeholder={`الدرجة / ${selected.maxScore}`}
                      value={g.score}
                      onChange={(e) => setGrades({ ...grades, [s.id]: { ...g, score: e.target.value } })}
                      className="text-left"
                      aria-label="الدرجة"
                    />
                    <Input
                      placeholder="ملاحظات للطالب (اختياري)…"
                      value={g.feedback}
                      onChange={(e) => setGrades({ ...grades, [s.id]: { ...g, feedback: e.target.value } })}
                      aria-label="ملاحظات التصحيح"
                    />
                    <Button onClick={() => void grade(s.id, selected.maxScore)} disabled={!g.score}>
                      {graded ? 'تحديث الدرجة' : 'حفظ الدرجة'}
                    </Button>
                  </div>
                </Card>
              );
            })}
            {!selectedSubs.length && (
              <p className="py-8 text-center text-sm text-ink/45">لا توجد تسليمات لهذا الواجب بعد.</p>
            )}
          </div>
        ) : null}
      </Modal>

      {/* Student: submit */}
      <Modal
        open={!!submitFor}
        onClose={() => setSubmitFor(null)}
        title={submitFor ? `تسليم: ${submitFor.titleAr}` : ''}
        subtitle={submitFor ? `${submitFor.courseTitle} · الاستحقاق ${fmtDateTime(submitFor.dueAt)} · الدرجة من ${num(submitFor.maxScore)}` : undefined}
        footer={
          <>
            <Button variant="outline" onClick={() => setSubmitFor(null)}>إلغاء</Button>
            <Button variant="accent" onClick={() => void submitAssignment()} disabled={submitting || (!submitForm.content.trim() && !submitForm.fileName.trim())}>
              <Send size={15} /> {submitting ? 'جارٍ الإرسال…' : submitFor?.mySubmission ? 'تحديث التسليم' : 'إرسال التسليم'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {submitFor?.description && (
            <p className="rounded-xl bg-primary/[0.04] px-4 py-3 text-sm leading-7 text-ink/70 dark:bg-white/[0.04] dark:text-white/70">
              {submitFor.description}
            </p>
          )}
          <Field label="إجابتك">
            <Textarea
              rows={6}
              value={submitForm.content}
              onChange={(e) => setSubmitForm({ ...submitForm, content: e.target.value })}
              placeholder="اكتب حلك أو ملخص ما أنجزته هنا… يمكنك أيضاً ذكر اسم ملف الحل بالأسفل."
            />
          </Field>
          <Field label="اسم ملف الحل (محاكاة رفع ملف في هذه النسخة)">
            <div className="flex items-center gap-2">
              <Input
                dir="ltr"
                value={submitForm.fileName}
                onChange={(e) => setSubmitForm({ ...submitForm, fileName: e.target.value })}
                placeholder="my_assignment.pdf"
                className="text-left"
              />
              <label className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-dashed border-primary/40 px-3.5 py-2.5 text-[13px] font-bold text-primary transition hover:bg-primary/5 dark:text-accent">
                <Paperclip size={15} /> اختيار ملف
                <input
                  type="file"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) setSubmitForm((prev) => ({ ...prev, fileName: f.name }));
                  }}
                />
              </label>
            </div>
            <p className="mt-1 text-[11px] text-ink/40">في بيئة الإنتاج سيُرفع الملف فعلياً إلى تخزين آمن؛ هنا يُحفظ اسمه مع التسليم.</p>
          </Field>
        </div>
      </Modal>

      <ConfirmModal
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={() => void doDeleteAssignment()}
        title="حذف الواجب؟"
        message={`سيتم حذف «${toDelete?.titleAr}» وجميع تسليمات الطلاب نهائياً.`}
        confirmLabel="نعم، حذف"
      />
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold transition ${
        active
          ? 'bg-primary text-white shadow-sm'
          : 'bg-white text-ink/60 ring-1 ring-primary/15 hover:bg-primary/5 dark:bg-white/5 dark:text-white/70'
      }`}
    >
      {icon}
      {children}
    </button>
  );
}
