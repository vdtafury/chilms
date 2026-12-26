import { Building2, Check, Palette, Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../auth/AuthContext';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  INSTITUTION_TYPE_LABELS,
  Input,
  LoadingCenter,
  PageHeader,
  Textarea,
  useAsync,
  useToast,
} from '../components/ui';
import {
  applyTheme,
  DEPARTMENT_ACCENTS,
  HIGHLIGHT_COLORS,
  READER_MODES,
  THEME_PRESETS,
  type InstitutionTheme,
} from '../theme';
import type { Institution } from '../types';

const PLAN_LABELS: Record<string, string> = { free: 'مجانية', pro: 'الاحترافية', enterprise: 'المؤسسات' };
const STATUS_LABELS: Record<string, string> = { active: 'نشطة', trial: 'تجريبية', suspended: 'موقوفة' };

const TOKEN_ROWS: Array<{ key: keyof InstitutionTheme; labelAr: string; usage: string }> = [
  { key: 'primary', labelAr: 'اللون الأساسي (Primary)', usage: 'الأزرار والروابط والسايدبار' },
  { key: 'primaryDark', labelAr: 'اللون الداكن (Primary Dark)', usage: 'التدرجات وحالة Hover' },
  { key: 'secondary', labelAr: 'الثانوي / المميز (Secondary)', usage: 'الأزرار البارزة واللمسات الذهبية' },
  { key: 'surfaceLight', labelAr: 'خلفية الصفحات الفاتحة', usage: 'الخلفية العامة للوضع النهاري' },
  { key: 'surfaceDark', labelAr: 'خلفية الوضع الداكن', usage: 'الخلفية العامة للوضع الليلي' },
  { key: 'ink', labelAr: 'النصوص الأساسية', usage: 'نصوص الواجهة الرئيسية' },
  { key: 'success', labelAr: 'النجاح والأمان (Emerald)', usage: 'حالات النجاح والتصحيح' },
];

export default function SettingsPage() {
  const { user, institution, tenantId, refresh } = useAuth();
  const toast = useToast();
  const targetId = institution?.id ?? (user?.role === 'PLATFORM_SUPER_ADMIN' ? tenantId : null);
  const { data, loading, reload } = useAsync<Institution | null>(
    () => (targetId ? api(`/institutions/${targetId}`) : Promise.resolve(null)),
    [targetId],
  );

  const [form, setForm] = useState({ nameAr: '', nameEn: '', email: '', phone: '', address: '', description: '' });
  const [theme, setTheme] = useState<InstitutionTheme | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data) {
      setForm({
        nameAr: data.nameAr, nameEn: data.nameEn || '', email: data.email || '',
        phone: data.phone || '', address: data.address || '', description: data.description || '',
      });
      if (data.theme) setTheme(data.theme);
    }
  }, [data]);

  if (user?.role === 'PLATFORM_SUPER_ADMIN' && !targetId) {
    return (
      <EmptyState
        icon={<Building2 size={28} />}
        title="إعدادات المؤسسات تتم من لوحة المنصة"
        desc="اختر مؤسسة من الشريط العلوي ثم عد إلى هنا، أو عدّل بياناتها من صفحة المؤسسات الشريكة. لكل مؤسسة ثيمها وإعداداتها المستقلة."
      />
    );
  }
  if (loading || !theme || !data) return <LoadingCenter />;

  const inst = data;
  const isAdmin = user?.role === 'INSTITUTION_ADMIN' || user?.role === 'PLATFORM_SUPER_ADMIN';

  const matchPreset = THEME_PRESETS.find(
    (p) => p.theme.primary.toLowerCase() === theme.primary.toLowerCase() && p.theme.secondary.toLowerCase() === theme.secondary.toLowerCase(),
  );

  const pickPreset = (t: InstitutionTheme) => {
    setTheme(t);
    applyTheme(t);
  };

  const saveAll = async () => {
    setSaving(true);
    try {
      await api(`/institutions/${inst.id}`, {
        method: 'PATCH',
        body: {
          ...(isAdmin ? form : {}),
          theme,
        },
      });
      toast('تم حفظ الإعدادات وتطبيق الثيم فوراً');
      await reload();
      await refresh();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'حدث خطأ', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="إعدادات المؤسسة"
        subtitle="هوية مؤسستك وثيمها — كل مؤسسة على CHILMS مستقلة تماماً"
        actions={
          <Button onClick={() => void saveAll()} disabled={saving}>
            <Save size={16} /> {saving ? 'جارٍ الحفظ…' : 'حفظ الإعدادات'}
          </Button>
        }
      />

      <div className="mb-6 flex flex-wrap gap-2">
        <Badge color={inst.status === 'active' ? '#059669' : '#b45309'}>الحالة: {STATUS_LABELS[inst.status] || inst.status}</Badge>
        <Badge color="#1e40af">الخطة: {PLAN_LABELS[inst.plan] || inst.plan}</Badge>
        <Badge color="#7a1b3d">{INSTITUTION_TYPE_LABELS[inst.type] || inst.type}</Badge>
        <Badge color="#b45309" className="num"><span dir="ltr">slug: {inst.slug}</span></Badge>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        {/* Profile */}
        <Card className="p-6">
          <h2 className="mb-5 flex items-center gap-2 font-extrabold text-ink dark:text-white">
            <Building2 size={18} className="text-primary dark:text-accent" /> بيانات المؤسسة
          </h2>
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="الاسم (عربي)">
                <Input value={form.nameAr} disabled={!isAdmin} onChange={(e) => setForm({ ...form, nameAr: e.target.value })} />
              </Field>
              <Field label="الاسم بالإنجليزية">
                <Input dir="ltr" value={form.nameEn} disabled={!isAdmin} onChange={(e) => setForm({ ...form, nameEn: e.target.value })} className="text-left" />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="البريد الإلكتروني">
                <Input dir="ltr" type="email" value={form.email} disabled={!isAdmin} onChange={(e) => setForm({ ...form, email: e.target.value })} className="text-left" />
              </Field>
              <Field label="الهاتف">
                <Input dir="ltr" value={form.phone} disabled={!isAdmin} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="text-left" />
              </Field>
            </div>
            <Field label="العنوان">
              <Input value={form.address} disabled={!isAdmin} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </Field>
            <Field label="نبذة عن المؤسسة">
              <Textarea rows={3} value={form.description} disabled={!isAdmin} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </Field>
            {!isAdmin && (
              <p className="rounded-xl bg-amber-50 px-3.5 py-2.5 text-[13px] font-semibold text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">
                البيانات الأساسية يعدّلها مدير المؤسسة فقط — يمكنك معاينة الثيم وتجربة ألوانه هنا.
              </p>
            )}
          </div>
        </Card>

        {/* Theme */}
        <Card className="p-6">
          <h2 className="mb-1 flex items-center gap-2 font-extrabold text-ink dark:text-white">
            <Palette size={18} className="text-primary dark:text-accent" /> ثيم المؤسسة
          </h2>
          <p className="mb-5 text-[13px] text-ink/50 dark:text-white/50">
            اختر ثيماً جاهزاً أو خصّص الألوان — يُطبق فوراً على كل الواجهة ويُحفظ لهذه المؤسسة فقط.
          </p>

          <div className="grid gap-2 sm:grid-cols-2">
            {THEME_PRESETS.map((p) => {
              const active = matchPreset?.id === p.id;
              return (
                <button
                  key={p.id}
                  onClick={() => pickPreset(p.theme)}
                  className={`rounded-2xl border-2 p-3.5 text-right transition ${active ? 'border-primary bg-primary/[0.05]' : 'border-primary/10 hover:border-primary/30'}`}
                >
                  <span className="mb-2 flex items-center gap-1.5">
                    <span className="h-7 w-7 rounded-full" style={{ backgroundColor: p.theme.primary }} />
                    <span className="h-7 w-7 rounded-full" style={{ backgroundColor: p.theme.secondary }} />
                    <span className="h-7 w-7 rounded-full border border-primary/15" style={{ backgroundColor: p.theme.surfaceLight }} />
                    {active && <Check size={16} className="ms-auto text-primary" />}
                  </span>
                  <span className="block text-sm font-bold text-ink dark:text-white">{p.labelAr}</span>
                  <span className="text-[11px] text-ink/45 dark:text-white/45">{p.hint}</span>
                  {p.id === 'chi' && (
                    <span className="mt-1.5 block text-[11px] font-bold text-accent">الافتراضي الرسمي لـ CHI</span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-6 space-y-2.5">
            {TOKEN_ROWS.map((row) => (
              <div key={row.key} className="flex items-center gap-3 rounded-xl bg-primary/[0.03] px-3.5 py-2.5 dark:bg-white/[0.04]">
                <input
                  type="color"
                  value={theme[row.key]}
                  onChange={(e) => {
                    const next = { ...theme, [row.key]: e.target.value };
                    setTheme(next);
                    applyTheme(next);
                  }}
                  className="h-9 w-11 shrink-0 cursor-pointer rounded-lg border border-primary/20 bg-white p-0.5"
                  aria-label={row.labelAr}
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-bold text-ink dark:text-white">{row.labelAr}</span>
                  <span className="block truncate text-[11px] text-ink/45 dark:text-white/45">{row.usage}</span>
                </span>
                <span className="num shrink-0 text-xs font-semibold text-ink/55" dir="ltr">{theme[row.key]}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Official palette reference */}
      <Card className="mt-6 p-6">
        <h2 className="mb-5 font-extrabold text-ink dark:text-white">مرجع ألوان CHI الرسمية في المنصة</h2>
        <div className="grid gap-6 md:grid-cols-3">
          <div>
            <h3 className="mb-3 text-sm font-bold text-ink/70 dark:text-white/70">ألوان تمييز التخصصات</h3>
            <div className="space-y-2">
              {DEPARTMENT_ACCENTS.map((d) => (
                <div key={d.color} className="flex items-center gap-2.5 text-[13px]">
                  <span className="h-6 w-6 rounded-lg" style={{ backgroundColor: d.color }} />
                  <span className="flex-1 font-semibold text-ink dark:text-white">{d.labelAr}</span>
                  <span className="num text-ink/45" dir="ltr">{d.color}</span>
                </div>
              ))}
            </div>
          </div>
          <div>
            <h3 className="mb-3 text-sm font-bold text-ink/70 dark:text-white/70">أوضاع القارئ التفاعلي</h3>
            <div className="space-y-2">
              {(Object.entries(READER_MODES) as Array<[string, (typeof READER_MODES)[keyof typeof READER_MODES]]>).map(([key, m]) => (
                <div key={key} className="flex items-center gap-2.5 text-[13px]">
                  <span className="flex h-6 w-9 items-center justify-center rounded-md text-[10px] font-bold ring-1 ring-black/10" style={{ backgroundColor: m.paper, color: m.ink }}>أب</span>
                  <span className="flex-1 font-semibold text-ink dark:text-white">{m.labelAr}</span>
                  <span className="num text-ink/45" dir="ltr">{m.paper}</span>
                </div>
              ))}
            </div>
          </div>
          <div>
            <h3 className="mb-3 text-sm font-bold text-ink/70 dark:text-white/70">ألوان التظليل</h3>
            <div className="flex flex-wrap gap-2">
              {HIGHLIGHT_COLORS.map((c) => (
                <span key={c} className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-bold text-ink/70 ring-1 ring-black/10" style={{ backgroundColor: `${c}55` }}>
                  <span className="h-3.5 w-3.5 rounded-full" style={{ backgroundColor: c }} />
                  <span className="num" dir="ltr">{c}</span>
                </span>
              ))}
            </div>
            <p className="mt-3 text-xs leading-5 text-ink/45 dark:text-white/45">
              تُستخدم هذه الألوان في القارئ التفاعلي لحفظ تظليلات الطلاب وملاحظاتهم على الكتب.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}

