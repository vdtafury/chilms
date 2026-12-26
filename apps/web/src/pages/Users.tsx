import { Pencil, Plus, Search, ShieldOff, ShieldCheck, UserPlus, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { api, fmtDate } from '../api';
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
  RoleBadge,
  Select,
  useAsync,
  useToast,
} from '../components/ui';
import type { Role, User } from '../types';

const CREATE_ROLES: Role[] = [
  'INSTITUTION_ADMIN', 'ACADEMIC_MANAGER', 'TEACHER', 'TEACHING_ASSISTANT', 'STUDENT', 'PARENT',
];

const ROLE_FILTERS: Array<{ value: string; label: string }> = [
  { value: '', label: 'الكل' },
  { value: 'INSTITUTION_ADMIN', label: 'مدير المؤسسة' },
  { value: 'ACADEMIC_MANAGER', label: 'المدير الأكاديمي' },
  { value: 'TEACHER', label: 'المدرسون' },
  { value: 'TEACHING_ASSISTANT', label: 'المعيدون' },
  { value: 'STUDENT', label: 'الطلاب' },
  { value: 'PARENT', label: 'أولياء الأمور' },
];

const emptyForm = { fullName: '', email: '', password: 'demo1234', role: 'STUDENT' as Role, phone: '', code: '', studentIds: [] as number[] };

export default function UsersPage() {
  const { user } = useAuth();
  const toast = useToast();
  const { data, loading, reload } = useAsync<User[]>(() => api('/users'));
  const { data: students } = useAsync<User[]>(() => api('/users/students'));
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const users = data || [];
  const allStudents = students || users.filter((u) => u.role === 'STUDENT');
  const canWrite = user?.role === 'PLATFORM_SUPER_ADMIN' || user?.role === 'INSTITUTION_ADMIN' || user?.role === 'ACADEMIC_MANAGER';

  const filtered = useMemo(() => {
    let rows = users;
    if (roleFilter) rows = rows.filter((u) => u.role === roleFilter);
    const q = search.trim().toLowerCase();
    if (q) rows = rows.filter((u) => u.fullName.toLowerCase().includes(q) || u.email.includes(q) || u.code?.toLowerCase().includes(q));
    return rows;
  }, [users, roleFilter, search]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (u: User) => {
    setEditing(u);
    setForm({
      fullName: u.fullName, email: u.email, password: '', role: u.role,
      phone: u.phone || '', code: u.code || '',
      studentIds: (u.linkedStudents || []).map((s) => s.id),
    });
    setModalOpen(true);
  };

  const save = async () => {
    setSaving(true);
    try {
      if (editing) {
        const body: Record<string, unknown> = {
          fullName: form.fullName, phone: form.phone, code: form.code, role: form.role,
        };
        if (form.password) body.password = form.password;
        if (form.role === 'PARENT') body.studentIds = form.studentIds;
        await api(`/users/${editing.id}`, { method: 'PATCH', body });
        toast('تم حفظ تعديلات المستخدم');
      } else {
        await api('/users', {
          method: 'POST',
          body: { ...form, studentIds: form.role === 'PARENT' ? form.studentIds : undefined },
        });
        toast('تم إنشاء المستخدم بنجاح');
      }
      setModalOpen(false);
      await reload();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'حدث خطأ', 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (u: User) => {
    try {
      await api(`/users/${u.id}`, { method: 'PATCH', body: { status: u.status === 'active' ? 'inactive' : 'active' } });
      toast(u.status === 'active' ? 'تم إيقاف الحساب' : 'تم تفعيل الحساب');
      await reload();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'حدث خطأ', 'error');
    }
  };

  if (loading) return <LoadingCenter />;
  if (user?.role === 'TEACHER' || user?.role === 'TEACHING_ASSISTANT') {
    // Teachers get a read-only roster view
    return (
      <div className="animate-fade-up">
        <PageHeader title="مستخدمو المؤسسة" subtitle="عرض للقراءة — إدارة الحسابات تتم من مدير المؤسسة" />
        <UsersTable users={filtered} search={search} setSearch={setSearch} roleFilter={roleFilter} setRoleFilter={setRoleFilter} />
      </div>
    );
  }

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="المستخدمون والأدوار"
        subtitle="كل مستخدم ينتمي لهذه المؤسسة فقط ودوره يحدد صلاحياته داخلها"
        actions={canWrite && <Button onClick={openCreate}><UserPlus size={17} /> إضافة مستخدم</Button>}
      />

      <div className="mb-5 flex flex-wrap items-center gap-2">
        {ROLE_FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => setRoleFilter(f.value)}
            className={`rounded-full px-3.5 py-1.5 text-[13px] font-bold transition ${
              roleFilter === f.value
                ? 'bg-primary text-white shadow-sm'
                : 'bg-white text-ink/60 ring-1 ring-primary/15 hover:bg-primary/5 dark:bg-white/5 dark:text-white/70'
            }`}
          >
            {f.label}
            {f.value && (
              <span className="num ms-1.5 opacity-70">
                {users.filter((u) => u.role === f.value).length}
              </span>
            )}
          </button>
        ))}
        <div className="relative ms-auto w-full sm:w-64">
          <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-primary/50" />
          <Input placeholder="ابحث بالاسم أو البريد أو الكود…" value={search} onChange={(e) => setSearch(e.target.value)} className="pe-9" />
        </div>
      </div>

      <UsersTable
        users={filtered}
        onEdit={canWrite ? openEdit : undefined}
        onToggleStatus={canWrite ? toggleStatus : undefined}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `تعديل: ${editing.fullName}` : 'إضافة مستخدم جديد'}
        subtitle="سيتمكن المستخدم الجديد من تسجيل الدخول فوراً بالبريد وكلمة المرور"
        wide
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>إلغاء</Button>
            <Button onClick={() => void save()} disabled={saving || form.fullName.trim().length < 2 || (!editing && (form.email.includes('@') === false || form.password.length < 6))}>
              {saving ? 'جارٍ الحفظ…' : 'حفظ'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="الاسم بالكامل *">
              <Input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
            </Field>
            <Field label="الدور *">
              <Select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role, studentIds: [] })}>
                {CREATE_ROLES.filter((r) => user?.role === 'INSTITUTION_ADMIN' || user?.role === 'PLATFORM_SUPER_ADMIN' || r !== 'INSTITUTION_ADMIN').map((r) => (
                  <option key={r} value={r}>
                    {({ INSTITUTION_ADMIN: 'مدير المؤسسة', ACADEMIC_MANAGER: 'المدير الأكاديمي', TEACHER: 'مدرّس', TEACHING_ASSISTANT: 'معيد / مساعد تدريس', STUDENT: 'طالب', PARENT: 'ولي أمر' } as Record<string, string>)[r]}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="البريد الإلكتروني *" hint={editing ? 'البريد لا يتغير من هنا' : undefined}>
              <Input dir="ltr" type="email" disabled={!!editing} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="text-left" />
            </Field>
            <Field label={editing ? 'كلمة مرور جديدة (اتركها فارغة للإبقاء)' : 'كلمة المرور *'}>
              <Input dir="ltr" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="text-left" />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="الهاتف">
              <Input dir="ltr" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="text-left" />
            </Field>
            <Field label="الكود (طالب / موظف)">
              <Input dir="ltr" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="2026-001" className="text-left" />
            </Field>
          </div>

          {form.role === 'PARENT' && (
            <div>
              <p className="mb-2 text-[13px] font-semibold text-ink/80 dark:text-white/80">ربط ولي الأمر بالأبناء (طلاب)</p>
              <div className="max-h-44 space-y-1 overflow-y-auto rounded-xl border border-primary/10 p-2 dark:border-white/10">
                {allStudents.map((s) => (
                  <label key={s.id} className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm hover:bg-primary/5 dark:hover:bg-white/5">
                    <input
                      type="checkbox"
                      checked={form.studentIds.includes(s.id)}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          studentIds: e.target.checked
                            ? [...form.studentIds, s.id]
                            : form.studentIds.filter((id) => id !== s.id),
                        })
                      }
                      className="h-4 w-4 accent-[#7a1b3d]"
                    />
                    <Avatar name={s.fullName} size={28} />
                    <span className="font-semibold text-ink dark:text-white">{s.fullName}</span>
                    <span className="num text-xs text-ink/40" dir="ltr">{s.code}</span>
                  </label>
                ))}
                {!allStudents.length && <p className="px-2 py-3 text-sm text-ink/45">لا يوجد طلاب حالياً — أنشئ طالباً أولاً ثم اربطه.</p>}
              </div>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}

function UsersTable({
  users,
  onEdit,
  onToggleStatus,
  search,
  setSearch,
  roleFilter,
  setRoleFilter,
}: {
  users: User[];
  onEdit?: (u: User) => void;
  onToggleStatus?: (u: User) => void;
  search?: string;
  setSearch?: (v: string) => void;
  roleFilter?: string;
  setRoleFilter?: (v: string) => void;
}) {
  void search; void setSearch; void roleFilter; void setRoleFilter;
  if (!users.length) {
    return <EmptyState icon={<Users size={28} />} title="لا يوجد مستخدمون مطابقون" desc="جرّب تغيير مرشح الدور أو كلمة البحث، أو أضف مستخدماً جديداً." />;
  }
  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="border-b border-primary/10 bg-primary/[0.04] text-right text-[12px] font-bold text-ink/55 dark:border-white/10 dark:bg-white/[0.04] dark:text-white/55">
              <th className="px-5 py-3.5">المستخدم</th>
              <th className="px-4 py-3.5">الدور</th>
              <th className="px-4 py-3.5">الكود</th>
              <th className="px-4 py-3.5">الحالة</th>
              <th className="px-4 py-3.5">تاريخ الانضمام</th>
              {(onEdit || onToggleStatus) && <th className="px-4 py-3.5">إجراءات</th>}
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-primary/[0.06] transition last:border-0 hover:bg-primary/[0.03] dark:border-white/[0.06] dark:hover:bg-white/[0.03]">
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <Avatar name={u.fullName} size={38} />
                    <div className="min-w-0">
                      <p className="truncate font-bold text-ink dark:text-white">{u.fullName}</p>
                      <p className="truncate text-xs text-ink/45" dir="ltr">{u.email}</p>
                      {u.role === 'PARENT' && u.linkedStudents?.length ? (
                        <p className="mt-0.5 truncate text-[11px] font-semibold text-violet-600 dark:text-violet-300">
                          مرتبط بـ: {u.linkedStudents.map((s) => s.fullName).join('، ')}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3"><RoleBadge role={u.role} /></td>
                <td className="px-4 py-3"><span className="num text-ink/60 dark:text-white/60" dir="ltr">{u.code || '—'}</span></td>
                <td className="px-4 py-3">
                  {u.status === 'active' ? <Badge color="#059669">نشط</Badge> : <Badge color="#dc2626">موقوف</Badge>}
                </td>
                <td className="px-4 py-3 text-ink/55 dark:text-white/55">{fmtDate(u.createdAt)}</td>
                {(onEdit || onToggleStatus) && (
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      {onEdit && (
                        <button onClick={() => onEdit(u)} className="flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-bold text-primary ring-1 ring-primary/20 transition hover:bg-primary hover:text-white dark:text-accent" aria-label={`تعديل ${u.fullName}`}>
                          <Pencil size={13} /> تعديل
                        </button>
                      )}
                      {onToggleStatus && (
                        <button
                          onClick={() => void onToggleStatus(u)}
                          className={`flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-bold ring-1 transition ${
                            u.status === 'active'
                              ? 'text-red-600 ring-red-200 hover:bg-red-50 dark:ring-red-500/30 dark:hover:bg-red-500/10'
                              : 'text-success ring-emerald-200 hover:bg-emerald-50 dark:ring-emerald-500/30'
                          }`}
                        >
                          {u.status === 'active' ? <ShieldOff size={13} /> : <ShieldCheck size={13} />}
                          {u.status === 'active' ? 'إيقاف' : 'تفعيل'}
                        </button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="flex items-center gap-1.5 border-t border-primary/10 px-5 py-3 text-xs text-ink/45 dark:border-white/10 dark:text-white/45">
        <Plus size={13} /> إجمالي: <span className="num font-bold">{users.length}</span> مستخدم معروض
      </p>
    </Card>
  );
}
