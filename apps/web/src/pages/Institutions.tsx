import { Building2, GraduationCap, Plus, Search, Sparkles, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { api, fmtDate, num } from '../api';
import { useAuth } from '../auth/AuthContext';
import {
  Badge,
  Button,
  Card,
  ConfirmModal,
  EmptyState,
  Field,
  INSTITUTION_TYPE_LABELS,
  Input,
  LoadingCenter,
  Modal,
  PageHeader,
  Select,
  StatCard,
  useAsync,
  useToast,
} from '../components/ui';
import { THEME_PRESETS } from '../theme';
import type { Institution } from '../types';

const STATUS_META: Record<string, { label: string; color: string }> = {
  active: { label: 'نشطة', color: '#059669' },
  trial: { label: 'تجريبية', color: '#b45309' },
  suspended: { label: 'موقوفة', color: '#dc2626' },
};

const PLAN_LABELS: Record<string, string> = { free: 'مجانية', pro: 'الاحترافية', enterprise: 'المؤسسات' };

interface FormState {
  nameAr: string;
  nameEn: string;
  type: string;
  email: string;
  phone: string;
  address: string;
  plan: string;
  status: string;
  themePreset: string;
  adminName: string;
  adminEmail: string;
  adminPassword: string;
}

const EMPTY_FORM: FormState = {
  nameAr: '', nameEn: '', type: 'university', email: '', phone: '', address: '',
  plan: 'pro', status: 'active', themePreset: 'chi',
  adminName: '', adminEmail: '', adminPassword: 'demo1234',
};

export default function InstitutionsPage() {
  const { user, selectTenant, tenantId } = useAuth();
  const toast = useToast();
  const { data, loading, reload } = useAsync<Institution[]>(() => api('/institutions'));
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [step, setStep] = useState(1);
  const [confirm, setConfirm] = useState<{ inst: Institution; action: 'suspend' | 'activate' } | null>(null);

  const rows = useMemo(() => {
    const all = data || [];
    const q = search.trim().toLowerCase();
    return q ? all.filter((i) => i.nameAr.toLowerCase().includes(q) || i.slug.includes(q)) : all;
  }, [data, search]);

  if (user?.role !== 'PLATFORM_SUPER_ADMIN') {
    return <EmptyState icon={<Building2 size={28} />} title="هذه الصفحة لمدير المنصة فقط" desc="مدير المنصة العام يدير كل المؤسسات الشريكة من هنا." />;
  }
  if (loading) return <LoadingCenter />;
  const list = data || [];

  const create = async () => {
    setSaving(true);
    try {
      await api('/institutions', {
        method: 'POST',
        body: {
          nameAr: form.nameAr, nameEn: form.nameEn, type: form.type, email: form.email,
          phone: form.phone, address: form.address, plan: form.plan, status: form.status,
          themePreset: form.themePreset,
          admin: { fullName: form.adminName, email: form.adminEmail, password: form.adminPassword, phone: form.phone },
        },
      });
      toast('تم إنشاء المؤسسة ومديرها بنجاح');
      setOpen(false);
      setForm(EMPTY_FORM);
      setStep(1);
      await reload();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'فشل الإنشاء', 'error');
    } finally {
      setSaving(false);
    }
  };

  const doConfirm = async () => {
    if (!confirm) return;
    try {
      await api(`/institutions/${confirm.inst.id}`, {
        method: 'PATCH',
        body: { status: confirm.action === 'suspend' ? 'suspended' : 'active' },
      });
      toast(confirm.action === 'suspend' ? 'تم إيقاف المؤسسة' : 'تم تفعيل المؤسسة');
      setConfirm(null);
      await reload();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'حدث خطأ', 'error');
    }
  };

  const enterTenant = (id: number) => {
    selectTenant(id);
    toast('أنت تعمل الآن داخل المؤسسة المختارة');
  };

  const step1Valid = form.nameAr.trim().length >= 2 && form.adminName.trim().length >= 2;
  const step2Valid = /.+@.+\..+/.test(form.adminEmail) && form.adminPassword.length >= 6;

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="المؤسسات الشريكة"
        subtitle="كل مؤسسة على CHILMS لها بياناتها ومستخدموها وثيمها — اختر مؤسسة للعمل داخلها"
        actions={
          <Button onClick={() => { setOpen(true); setStep(1); }}>
            <Plus size={17} /> مؤسسة جديدة
          </Button>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard icon={<Building2 size={20} />} label="إجمالي المؤسسات" value={num(list.length)} />
        <StatCard icon={<Sparkles size={20} />} label="نشطة" value={num(list.filter((i) => i.status === 'active').length)} color="#065f46" />
        <StatCard icon={<Users size={20} />} label="إجمالي المستخدمين" value={num(list.reduce((a, i) => a + (i.stats?.users || 0), 0))} color="#b45309" />
      </div>

      <div className="relative mb-5 max-w-md">
        <Search size={17} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-primary/50" />
        <Input placeholder="ابحث باسم المؤسسة…" value={search} onChange={(e) => setSearch(e.target.value)} className="pe-10" />
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {rows.map((inst) => {
          const meta = STATUS_META[inst.status] || STATUS_META.trial;
          const isCurrent = tenantId === inst.id;
          return (
            <Card key={inst.id} className="flex flex-col p-5">
              <div className="flex items-start gap-3">
                <span
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-xl font-extrabold text-white"
                  style={{ background: `linear-gradient(135deg, ${inst.theme?.primary || '#7a1b3d'}, ${inst.theme?.primaryDark || '#4e0f27'})` }}
                >
                  {inst.nameAr.trim()[0] || '؟'}
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate font-extrabold text-ink dark:text-white">{inst.nameAr}</h3>
                  <p className="truncate text-xs text-ink/50 dark:text-white/50" dir="ltr">
                    {inst.slug} · {inst.nameEn || ''}
                  </p>
                </div>
                <Badge color={meta.color}>{meta.label}</Badge>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-1.5">
                <Badge color="#7a1b3d">{INSTITUTION_TYPE_LABELS[inst.type] || inst.type}</Badge>
                <Badge color="#1e40af">{PLAN_LABELS[inst.plan] || inst.plan}</Badge>
                {inst.theme?.primary === '#7a1b3d' && <Badge color="#b45309">ثيم CHI</Badge>}
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-primary/[0.05] py-2 dark:bg-white/[0.05]">
                  <p className="num text-base font-extrabold text-ink dark:text-white">{num(inst.stats?.users || 0)}</p>
                  <p className="text-[11px] text-ink/50 dark:text-white/50">مستخدم</p>
                </div>
                <div className="rounded-xl bg-primary/[0.05] py-2 dark:bg-white/[0.05]">
                  <p className="num text-base font-extrabold text-ink dark:text-white">{num(inst.stats?.students || 0)}</p>
                  <p className="text-[11px] text-ink/50 dark:text-white/50">طالب</p>
                </div>
                <div className="rounded-xl bg-primary/[0.05] py-2 dark:bg-white/[0.05]">
                  <p className="num text-base font-extrabold text-ink dark:text-white">{num(inst.stats?.courses || 0)}</p>
                  <p className="text-[11px] text-ink/50 dark:text-white/50">كورس</p>
                </div>
              </div>

              <p className="mt-3 text-[11px] text-ink/40 dark:text-white/40">أُنشئت في {fmtDate(inst.createdAt)}</p>

              <div className="mt-4 flex gap-2 border-t border-primary/10 pt-4 dark:border-white/10">
                {isCurrent ? (
                  <Button variant="outline" className="flex-1" onClick={() => selectTenant(null)}>
                    الخروج من المؤسسة
                  </Button>
                ) : (
                  <Button className="flex-1" onClick={() => enterTenant(inst.id)}>
                    <GraduationCap size={16} /> الدخول كمؤسسة
                  </Button>
                )}
                {inst.status !== 'suspended' ? (
                  <Button variant="outline" onClick={() => setConfirm({ inst, action: 'suspend' })}>إيقاف</Button>
                ) : (
                  <Button variant="accent" onClick={() => setConfirm({ inst, action: 'activate' })}>تفعيل</Button>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      {!rows.length && !loading && (
        <EmptyState icon={<Building2 size={28} />} title="لا توجد مؤسسات مطابقة" desc="أنشئ أول مؤسسة شريكة من زر «مؤسسة جديدة»." />
      )}

      {/* Create wizard */}
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={step === 1 ? 'إنشاء مؤسسة جديدة — الخطوة 1 من 2' : 'إنشاء مؤسسة جديدة — الخطوة 2 من 2'}
        subtitle={step === 1 ? 'بيانات المؤسسة ونوعها وثيمها الافتراضي' : 'حساب مدير المؤسسة (Institution Admin)'}
        wide
        footer={
          step === 1 ? (
            <>
              <Button variant="outline" onClick={() => setOpen(false)}>إلغاء</Button>
              <Button disabled={!step1Valid} onClick={() => setStep(2)}>التالي</Button>
            </>
          ) : (
            <>
              <Button variant="outline" onClick={() => setStep(1)}>السابق</Button>
              <Button disabled={!step2Valid || saving} onClick={() => void create()}>
                {saving ? 'جارٍ الإنشاء…' : 'إنشاء المؤسسة'}
              </Button>
            </>
          )
        }
      >
        {step === 1 ? (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="اسم المؤسسة (عربي) *"><Input value={form.nameAr} onChange={(e) => setForm({ ...form, nameAr: e.target.value })} placeholder="مثال: جامعة النيل الأهلية" /></Field>
              <Field label="الاسم بالإنجليزية"><Input dir="ltr" value={form.nameEn} onChange={(e) => setForm({ ...form, nameEn: e.target.value })} placeholder="Nile University" /></Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="نوع المؤسسة">
                <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                  {Object.entries(INSTITUTION_TYPE_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </Select>
              </Field>
              <Field label="الخطة">
                <Select value={form.plan} onChange={(e) => setForm({ ...form, plan: e.target.value })}>
                  <option value="free">مجانية</option>
                  <option value="pro">الاحترافية</option>
                  <option value="enterprise">المؤسسات</option>
                </Select>
              </Field>
              <Field label="الحالة عند الإنشاء">
                <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  <option value="active">نشطة</option>
                  <option value="trial">تجريبية</option>
                </Select>
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="بريد المؤسسة"><Input dir="ltr" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="info@inst.edu" /></Field>
              <Field label="الهاتف"><Input dir="ltr" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
            </div>
            <Field label="العنوان"><Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></Field>

            <div>
              <p className="mb-2 text-[13px] font-semibold text-ink/80 dark:text-white/80">ثيم المؤسسة الافتراضي</p>
              <div className="grid gap-2 sm:grid-cols-4">
                {THEME_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setForm({ ...form, themePreset: p.id })}
                    className={`rounded-2xl border-2 p-3 text-right transition ${form.themePreset === p.id ? 'border-primary bg-primary/[0.05]' : 'border-primary/10 hover:border-primary/30'}`}
                  >
                    <span className="mb-2 flex gap-1.5">
                      <span className="h-6 w-6 rounded-full" style={{ backgroundColor: p.theme.primary }} />
                      <span className="h-6 w-6 rounded-full" style={{ backgroundColor: p.theme.secondary }} />
                      <span className="h-6 w-6 rounded-full border border-primary/15" style={{ backgroundColor: p.theme.surfaceLight }} />
                    </span>
                    <span className="block text-[13px] font-bold text-ink dark:text-white">{p.labelAr}</span>
                    <span className="text-[11px] text-ink/45 dark:text-white/45">{p.hint}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="اسم مدير المؤسسة *"><Input value={form.adminName} onChange={(e) => setForm({ ...form, adminName: e.target.value })} /></Field>
              <Field label="البريد الإلكتروني *"><Input dir="ltr" type="email" value={form.adminEmail} onChange={(e) => setForm({ ...form, adminEmail: e.target.value })} placeholder="admin@inst.edu" /></Field>
            </div>
            <Field label="كلمة المرور المؤقتة" hint="سيستخدمها المدير في أول دخول — يمكن تغييرها لاحقاً من إدارة المستخدمين.">
              <Input dir="ltr" value={form.adminPassword} onChange={(e) => setForm({ ...form, adminPassword: e.target.value })} />
            </Field>
            <p className="rounded-xl bg-primary/[0.05] px-4 py-3 text-[13px] leading-6 text-ink/65 dark:bg-white/[0.04] dark:text-white/65">
              سيُنشأ حساب <b>مدير المؤسسة (Institution Admin)</b> مرتبط بهذه المؤسسة فقط، ويمكنه بعد ذلك
              بناء الهيكل الأكاديمي وإضافة المستخدمين والكورسات بشكل مستقل تماماً.
            </p>
          </div>
        )}
      </Modal>

      <ConfirmModal
        open={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={() => void doConfirm()}
        title={confirm?.action === 'suspend' ? 'إيقاف المؤسسة؟' : 'تفعيل المؤسسة؟'}
        message={
          confirm?.action === 'suspend'
            ? `سيتم إيقاف «${confirm.inst.nameAr}» ولن يتمكن مستخدموها من تسجيل الدخول حتى إعادة التفعيل.`
            : `سيتم تفعيل «${confirm?.inst.nameAr}» وإتاحة الدخول لمستخدميها فوراً.`
        }
        confirmLabel={confirm?.action === 'suspend' ? 'نعم، إيقاف' : 'نعم، تفعيل'}
      />
    </div>
  );
}
