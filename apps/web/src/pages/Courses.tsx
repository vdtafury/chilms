import { BookOpen, GraduationCap, Pencil, Plus, Search, Trash2, UserMinus, UserPlus, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { api, fmtDateTime, num } from '../api';
import { useAuth } from '../auth/AuthContext';
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  LoadingCenter,
  Modal,
  PageHeader,
  Select,
  Textarea,
  UNIT_KIND_LABELS,
  useAsync,
  useToast,
} from '../components/ui';
import { ACCENT_PALETTE } from '../theme';
import type { AcademicUnit, Assignment, Course, User } from '../types';

const emptyForm = {
  code: '', titleAr: '', titleEn: '', description: '', credits: '3',
  unitId: '', teacherId: '', taId: '', semesterLabel: '', accentColor: '#7a1b3d', capacity: '0',
};

export default function CoursesPage() {
  const { user, institution } = useAuth();
  const toast = useToast();
  const { data, loading, reload } = useAsync<Course[]>(() => api('/courses'));
  const { data: allUsers } = useAsync<User[]>(() => api('/users'));
  const { data: units } = useAsync<AcademicUnit[]>(() => api('/units'));

  const [search, setSearch] = useState('');
  const [unitFilter, setUnitFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Course | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const [detail, setDetail] = useState<Course | null>(null);
  const [detailStudents, setDetailStudents] = useState<User[]>([]);
  const [detailAssignments, setDetailAssignments] = useState<Assignment[]>([]);
  const [enrollPick, setEnrollPick] = useState<string>('');
  const [detailLoading, setDetailLoading] = useState(false);

  const courses = data || [];
  const users = allUsers || [];
  const teachers = users.filter((u) => u.role === 'TEACHER');
  const tas = users.filter((u) => u.role === 'TEACHING_ASSISTANT' || u.role === 'TEACHER');
  const students = users.filter((u) => u.role === 'STUDENT' && u.status === 'active');
  const unitList = units || [];

  const canCreate = ['PLATFORM_SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ACADEMIC_MANAGER', 'TEACHER'].includes(user?.role || '');
  const canManageRoster = ['PLATFORM_SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ACADEMIC_MANAGER', 'TEACHER', 'TEACHING_ASSISTANT'].includes(user?.role || '');

  const filtered = useMemo(() => {
    let rows = courses;
    if (unitFilter) rows = rows.filter((c) => String(c.unitId) === unitFilter);
    const q = search.trim().toLowerCase();
    if (q) rows = rows.filter((c) => c.titleAr.toLowerCase().includes(q) || c.code.toLowerCase().includes(q));
    return rows;
  }, [courses, search, unitFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...emptyForm,
      teacherId: user?.role === 'TEACHER' ? String(user.id) : '',
      accentColor: '#00c451',
    });
    setModalOpen(true);
  };

  const openEdit = (c: Course) => {
    setEditing(c);
    setForm({
      code: c.code, titleAr: c.titleAr, titleEn: c.titleEn, description: c.description,
      credits: String(c.credits), unitId: c.unitId ? String(c.unitId) : '',
      teacherId: c.teacherId ? String(c.teacherId) : '', taId: c.taId ? String(c.taId) : '',
      semesterLabel: c.semesterLabel, accentColor: c.accentColor || '#7a1b3d', capacity: String(c.capacity || 0),
    });
    setModalOpen(true);
  };

  const save = async () => {
    setSaving(true);
    const payload = {
      code: form.code, titleAr: form.titleAr, titleEn: form.titleEn, description: form.description,
      credits: Number(form.credits) || 3,
      unitId: form.unitId ? Number(form.unitId) : null,
      teacherId: form.teacherId ? Number(form.teacherId) : null,
      taId: form.taId ? Number(form.taId) : null,
      semesterLabel: form.semesterLabel, accentColor: form.accentColor, capacity: Number(form.capacity) || 0,
      status: 'active',
    };
    try {
      if (editing) await api(`/courses/${editing.id}`, { method: 'PATCH', body: payload });
      else await api('/courses', { method: 'POST', body: payload });
      toast(editing ? 'تم حفظ تعديلات الكورس' : 'تم إنشاء الكورس بنجاح');
      setModalOpen(false);
      await reload();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'حدث خطأ', 'error');
    } finally {
      setSaving(false);
    }
  };

  const openDetail = async (c: Course) => {
    setDetail(c);
    setDetailLoading(true);
    setEnrollPick('');
    try {
      const full = await api<Course>(`/courses/${c.id}`);
      setDetail(full);
      setDetailStudents(full.students || []);
      const assigns = await api<Assignment[]>('/assignments').catch(() => [] as Assignment[]);
      setDetailAssignments((assigns || []).filter((a) => a.courseId === c.id));
    } catch (e) {
      toast(e instanceof Error ? e.message : 'حدث خطأ', 'error');
    } finally {
      setDetailLoading(false);
    }
  };

  const enroll = async () => {
    if (!detail || !enrollPick) return;
    try {
      await api(`/courses/${detail.id}/enroll`, { method: 'POST', body: { studentIds: [Number(enrollPick)] } });
      toast('تم تسجيل الطالب في الكورس');
      setEnrollPick('');
      await reload();
      await openDetail(detail);
    } catch (e) {
      toast(e instanceof Error ? e.message : 'حدث خطأ', 'error');
    }
  };

  const unenroll = async (studentId: number) => {
    if (!detail) return;
    try {
      await api(`/courses/${detail.id}/enroll/${studentId}`, { method: 'DELETE' });
      toast('تم حذف الطالب من الكورس');
      await reload();
      await openDetail(detail);
    } catch (e) {
      toast(e instanceof Error ? e.message : 'حدث خطأ', 'error');
    }
  };

  if (loading) return <LoadingCenter />;

  const notEnrolled = students.filter((s) => !detailStudents.some((d) => d.id === s.id));

  return (
    <div className="animate-fade-up">
      <PageHeader
        title={user?.role === 'TEACHER' || user?.role === 'TEACHING_ASSISTANT' ? 'كورساتي' : 'كورسات المؤسسة'}
        subtitle={`${institution?.nameAr || ''} — ${num(filtered.length)} كورس معروض`}
        actions={
          canCreate && (
            <Button onClick={openCreate}>
              <Plus size={17} /> كورس جديد
            </Button>
          )
        }
      />

      <div className="mb-5 flex flex-wrap gap-3">
        <div className="relative w-full sm:w-72">
          <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-primary/50" />
          <Input placeholder="ابحث باسم الكورس أو الكود…" value={search} onChange={(e) => setSearch(e.target.value)} className="pe-9" />
        </div>
        <Select value={unitFilter} onChange={(e) => setUnitFilter(e.target.value)} className="w-full sm:w-64">
          <option value="">كل الوحدات الأكاديمية</option>
          {unitList.map((u) => (
            <option key={u.id} value={u.id}>
              {UNIT_KIND_LABELS[u.kind] || u.kind}: {u.nameAr}
            </option>
          ))}
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<GraduationCap size={28} />}
          title="لا توجد كورسات مطابقة"
          desc={canCreate ? 'أنشئ أول كورس واربطه بوحدة أكاديمية ومدرّس، ثم سجّل الطلاب.' : 'لا توجد كورسات متاحة لك حالياً.'}
          action={canCreate ? <Button onClick={openCreate}><Plus size={16} /> إنشاء كورس</Button> : undefined}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((c) => (
            <Card key={c.id} className="group flex flex-col overflow-hidden">
              <div className="h-1.5" style={{ backgroundColor: c.accentColor || '#7a1b3d' }} />
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <span className="num rounded-lg px-2.5 py-1 text-xs font-extrabold text-white" style={{ backgroundColor: c.accentColor || '#7a1b3d' }} dir="ltr">
                    {c.code || 'بدون كود'}
                  </span>
                  <Badge color="#7a1b3d">{num(c.credits)} ساعة معتمدة</Badge>
                </div>
                <button onClick={() => void openDetail(c)} className="mt-3 text-right">
                  <h3 className="text-[17px] font-extrabold leading-snug text-ink transition group-hover:text-primary dark:text-white">{c.titleAr}</h3>
                  {c.titleEn && <p className="mt-0.5 truncate text-xs text-ink/45" dir="ltr">{c.titleEn}</p>}
                </button>
                {c.description && <p className="mt-2 line-clamp-2 text-[13px] leading-6 text-ink/55 dark:text-white/55">{c.description}</p>}

                <div className="mt-4 space-y-2 text-[13px]">
                  {c.teacher && (
                    <p className="flex items-center gap-2 text-ink/65 dark:text-white/65">
                      <Avatar name={c.teacher.fullName} size={24} /> <span className="font-semibold">{c.teacher.fullName}</span>
                      <span className="text-ink/40">· مدرّس</span>
                    </p>
                  )}
                  {c.unit && (
                    <p className="flex items-center gap-2 text-ink/55 dark:text-white/55">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: c.unit.accentColor || c.accentColor }} />
                      {UNIT_KIND_LABELS[c.unit.kind] || c.unit.kind}: {c.unit.nameAr}
                    </p>
                  )}
                  {c.semesterLabel && <p className="text-ink/45 dark:text-white/45">{c.semesterLabel}</p>}
                </div>

                <div className="mt-auto flex items-center gap-4 border-t border-primary/10 pt-4 dark:border-white/10">
                  <span className="flex items-center gap-1.5 text-[13px] font-semibold text-ink/60 dark:text-white/60">
                    <Users size={15} className="text-primary" /> <span className="num">{num(c.enrolledCount || 0)}</span> طالب
                  </span>
                  <span className="flex items-center gap-1.5 text-[13px] font-semibold text-ink/60 dark:text-white/60">
                    <BookOpen size={15} className="text-accent" /> <span className="num">{num(c.assignmentsCount || 0)}</span> واجب
                  </span>
                  <span className="ms-auto flex gap-1.5">
                    <button onClick={() => void openDetail(c)} className="rounded-lg bg-primary/[0.07] px-3 py-1.5 text-xs font-bold text-primary ring-1 ring-primary/15 transition hover:bg-primary hover:text-white dark:text-accent">
                      التفاصيل
                    </button>
                    {canCreate && (
                      <button onClick={() => openEdit(c)} className="flex h-7 w-7 items-center justify-center rounded-lg text-ink/50 ring-1 ring-primary/15 transition hover:bg-primary/10 hover:text-primary dark:text-white/50" aria-label="تعديل الكورس">
                        <Pencil size={13} />
                      </button>
                    )}
                  </span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create / edit */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `تعديل: ${editing.titleAr}` : 'إنشاء كورس جديد'}
        subtitle="اربط الكورس بوحدة أكاديمية ومدرّس، ويمكنك تسجيل الطلاب لاحقاً من التفاصيل"
        wide
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>إلغاء</Button>
            <Button onClick={() => void save()} disabled={saving || !form.titleAr.trim()}>
              {saving ? 'جارٍ الحفظ…' : 'حفظ الكورس'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="كود الكورس">
              <Input dir="ltr" placeholder="CS101" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} className="text-left" />
            </Field>
            <Field label="الساعات المعتمدة">
              <Input type="number" min="0" step="0.5" value={form.credits} onChange={(e) => setForm({ ...form, credits: e.target.value })} dir="ltr" className="text-left" />
            </Field>
            <Field label="السعة القصوى (0 = مفتوح)">
              <Input type="number" min="0" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} dir="ltr" className="text-left" />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="عنوان الكورس (عربي) *">
              <Input value={form.titleAr} onChange={(e) => setForm({ ...form, titleAr: e.target.value })} />
            </Field>
            <Field label="العنوان بالإنجليزية">
              <Input dir="ltr" value={form.titleEn} onChange={(e) => setForm({ ...form, titleEn: e.target.value })} className="text-left" />
            </Field>
          </div>
          <Field label="وصف الكورس">
            <Textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="الوحدة الأكاديمية (قسم / كلية…)">
              <Select value={form.unitId} onChange={(e) => setForm({ ...form, unitId: e.target.value })}>
                <option value="">— بدون ربط —</option>
                {unitList.map((u) => (
                  <option key={u.id} value={u.id}>{UNIT_KIND_LABELS[u.kind] || u.kind}: {u.nameAr}</option>
                ))}
              </Select>
            </Field>
            <Field label="الفصل الدراسي">
              <Input value={form.semesterLabel} onChange={(e) => setForm({ ...form, semesterLabel: e.target.value })} placeholder="الفصل الأول 2026/2027" />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="المدرّس">
              <Select value={form.teacherId} onChange={(e) => setForm({ ...form, teacherId: e.target.value })} disabled={user?.role === 'TEACHER'}>
                <option value="">— لم يُسند بعد —</option>
                {teachers.map((t) => <option key={t.id} value={t.id}>{t.fullName}</option>)}
              </Select>
            </Field>
            <Field label="المعيد / مساعد التدريس">
              <Select value={form.taId} onChange={(e) => setForm({ ...form, taId: e.target.value })}>
                <option value="">— بدون —</option>
                {tas.map((t) => <option key={t.id} value={t.id}>{t.fullName} ({t.role === 'TEACHER' ? 'مدرّس' : 'معيد'})</option>)}
              </Select>
            </Field>
          </div>
          <div>
            <p className="mb-2 text-[13px] font-semibold text-ink/80 dark:text-white/80">لون تمييز الكورس</p>
            <div className="flex flex-wrap items-center gap-2">
              {ACCENT_PALETTE.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setForm({ ...form, accentColor: c })}
                  className={`h-9 w-9 rounded-full transition ${form.accentColor === c ? 'ring-2 ring-primary ring-offset-2 dark:ring-accent' : 'hover:scale-110'}`}
                  style={{ backgroundColor: c }}
                  aria-label={c}
                  dir="ltr"
                />
              ))}
              <input type="color" value={form.accentColor} onChange={(e) => setForm({ ...form, accentColor: e.target.value })} className="h-9 w-12 cursor-pointer rounded-lg border border-primary/20 bg-white p-0.5" aria-label="لون مخصص" />
              <span className="num text-xs text-ink/45" dir="ltr">{form.accentColor}</span>
            </div>
          </div>
        </div>
      </Modal>

      {/* Detail drawer */}
      <Modal
        open={!!detail}
        onClose={() => setDetail(null)}
        title={detail?.titleAr || ''}
        subtitle={detail ? `${detail.code || ''} · ${num(detail.credits)} ساعة معتمدة ${detail.semesterLabel ? '· ' + detail.semesterLabel : ''}` : undefined}
        wide
        footer={detail && canCreate ? <Button variant="outline" onClick={() => { setDetail(null); openEdit(detail); }}><Pencil size={15} /> تعديل الكورس</Button> : undefined}
      >
        {detailLoading ? (
          <LoadingCenter text="جارٍ تحميل تفاصيل الكورس…" />
        ) : detail ? (
          <div className="space-y-6">
            {detail.description && <p className="text-sm leading-7 text-ink/65 dark:text-white/65">{detail.description}</p>}

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-primary/[0.05] p-3.5 dark:bg-white/[0.05]">
                <p className="text-[11px] font-bold text-ink/45">المدرّس</p>
                <p className="mt-1 font-bold text-ink dark:text-white">{detail.teacher?.fullName || 'لم يُسند'}</p>
              </div>
              <div className="rounded-xl bg-primary/[0.05] p-3.5 dark:bg-white/[0.05]">
                <p className="text-[11px] font-bold text-ink/45">المعيد</p>
                <p className="mt-1 font-bold text-ink dark:text-white">{detail.ta?.fullName || '—'}</p>
              </div>
              <div className="rounded-xl bg-primary/[0.05] p-3.5 dark:bg-white/[0.05]">
                <p className="text-[11px] font-bold text-ink/45">الوحدة الأكاديمية</p>
                <p className="mt-1 font-bold text-ink dark:text-white">{detail.unit?.nameAr || '—'}</p>
              </div>
            </div>

            <div>
              <h3 className="mb-3 flex items-center gap-2 font-extrabold text-ink dark:text-white">
                <Users size={17} className="text-primary" /> الطلاب المسجلون ({num(detailStudents.length)})
              </h3>
              {canManageRoster && (
                <div className="mb-3 flex gap-2">
                  <Select value={enrollPick} onChange={(e) => setEnrollPick(e.target.value)} className="flex-1">
                    <option value="">اختر طالباً للتسجيل…</option>
                    {notEnrolled.map((s) => (
                      <option key={s.id} value={s.id}>{s.fullName} {s.code ? `(${s.code})` : ''}</option>
                    ))}
                  </Select>
                  <Button onClick={() => void enroll()} disabled={!enrollPick}>
                    <UserPlus size={15} /> تسجيل
                  </Button>
                </div>
              )}
              <div className="space-y-1.5">
                {detailStudents.map((s) => (
                  <div key={s.id} className="flex items-center gap-3 rounded-xl bg-primary/[0.03] px-3 py-2 dark:bg-white/[0.03]">
                    <Avatar name={s.fullName} size={32} />
                    <span className="flex-1 font-semibold text-ink dark:text-white">{s.fullName}</span>
                    <span className="num text-xs text-ink/45" dir="ltr">{s.code}</span>
                    {canManageRoster && (
                      <button onClick={() => void unenroll(s.id)} className="flex h-8 w-8 items-center justify-center rounded-lg text-red-500 transition hover:bg-red-50 dark:hover:bg-red-500/10" title="حذف من الكورس" aria-label="حذف من الكورس">
                        <UserMinus size={16} />
                      </button>
                    )}
                  </div>
                ))}
                {!detailStudents.length && <p className="py-3 text-center text-sm text-ink/45">لا يوجد طلاب مسجلون بعد.</p>}
              </div>
            </div>

            <div>
              <h3 className="mb-3 flex items-center gap-2 font-extrabold text-ink dark:text-white">
                <BookOpen size={17} className="text-accent" /> واجبات هذا الكورس ({num(detailAssignments.length)})
              </h3>
              <div className="space-y-2">
                {detailAssignments.map((a) => (
                  <div key={a.id} className="flex items-center gap-3 rounded-xl bg-primary/[0.03] px-3.5 py-2.5 dark:bg-white/[0.03]">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-bold text-ink dark:text-white">{a.titleAr}</span>
                      <span className="text-xs text-ink/45">الاستحقاق: {fmtDateTime(a.dueAt)} · النهاية {num(a.maxScore)}</span>
                    </span>
                    <Badge color="#7a1b3d">{num(a.submissionsCount || 0)} تسليم</Badge>
                  </div>
                ))}
                {!detailAssignments.length && <p className="py-3 text-center text-sm text-ink/45">لا توجد واجبات لهذا الكورس بعد.</p>}
              </div>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
