import {
  BookOpen,
  Building2,
  Eye,
  EyeOff,
  GraduationCap,
  Layers,
  Lock,
  Mail,
  Sparkles,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth/AuthContext';
import { Button, Field, Input, Modal, Select, useToast } from '../components/ui';
import { INSTITUTION_TYPE_LABELS } from '../components/ui';
import { applyTheme } from '../theme';
import type { PublicInstitution } from '../types';

const DEMO_ACCOUNTS: Array<{ label: string; email: string; slug?: string; hint: string }> = [
  { label: 'مدير المنصة', email: 'super@chilms.io', hint: 'PLATFORM_SUPER_ADMIN' },
  { label: 'مدير المؤسسة', email: 'admin@chi.edu', slug: 'chi', hint: 'CHI — Institution Admin' },
  { label: 'المدير الأكاديمي', email: 'manager@chi.edu', slug: 'chi', hint: 'Academic Manager' },
  { label: 'مدرّس الحاسب', email: 'teacher.cs@chi.edu', slug: 'chi', hint: 'Teacher — CS' },
  { label: 'معيد', email: 'ta@chi.edu', slug: 'chi', hint: 'Teaching Assistant' },
  { label: 'طالب', email: 'omar@chi.edu', slug: 'chi', hint: 'Student — عمر حسان' },
  { label: 'ولي أمر', email: 'parent@chi.edu', slug: 'chi', hint: 'Parent — هاني حسان' },
];

const FEATURES = [
  { icon: <Layers size={18} />, title: 'نظام واحد لكل المؤسسات', desc: 'جامعة، مدرسة، سنتر أو أكاديمية — Multi-Tenant SaaS من اليوم الأول' },
  { icon: <Users size={18} />, title: '7 أدوار متكاملة', desc: 'من مدير المنصة إلى ولي الأمر، بصلاحيات واضحة ومعزولة' },
  { icon: <BookOpen size={18} />, title: 'قارئ تفاعلي', desc: 'تظليل وملاحظات و3 أوضاع قراءة: نهاري، دافئ، وليلي' },
  { icon: <Sparkles size={18} />, title: 'ثيم كل مؤسسة', desc: 'الثيم الافتراضي بعنابي CHI والذهبي — وقابل للتخصيص بالكامل' },
];

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [institutions, setInstitutions] = useState<PublicInstitution[]>([]);
  const [slug, setSlug] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('demo1234');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [registerOpen, setRegisterOpen] = useState(false);
  const [regLoading, setRegLoading] = useState(false);
  const [reg, setReg] = useState({
    nameAr: '', nameEn: '', type: 'university', email: '', phone: '',
    adminName: '', adminEmail: '', adminPassword: 'demo1234',
  });

  useEffect(() => {
    if (user) navigate('/app/dashboard', { replace: true });
  }, [user, navigate]);

  useEffect(() => {
    api<PublicInstitution[]>('/institutions/public', { skipTenant: true })
      .then((rows) => {
        setInstitutions(rows);
        const chi = rows.find((r) => r.slug === 'chi');
        if (chi) {
          setSlug(chi.slug);
          applyTheme(chi.theme);
        }
      })
      .catch(() => {});
  }, []);

  const onSlugChange = (v: string) => {
    setSlug(v);
    const inst = institutions.find((i) => i.slug === v);
    if (inst) applyTheme(inst.theme);
  };

  const submit = async (e?: React.FormEvent, override?: { email: string; slug: string }) => {
    e?.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(override?.email || email, password, override?.slug || slug || undefined);
      navigate('/app/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تسجيل الدخول');
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = (acc: (typeof DEMO_ACCOUNTS)[number]) => {
    setEmail(acc.email);
    setPassword('demo1234');
    const s = acc.slug || '';
    setSlug(s);
    void submit(undefined, { email: acc.email, slug: s });
  };

  const submitRegister = async () => {
    setRegLoading(true);
    try {
      const res = await api<{ institution: { slug: string } }>('/institutions/register', {
        method: 'POST',
        skipTenant: true,
        body: {
          nameAr: reg.nameAr,
          nameEn: reg.nameEn,
          type: reg.type,
          email: reg.email,
          phone: reg.phone,
          admin: { fullName: reg.adminName, email: reg.adminEmail, password: reg.adminPassword },
        },
      });
      toast('تم إنشاء مؤسستك التجريبية بنجاح');
      setRegisterOpen(false);
      setSlug(res.institution.slug);
      setEmail(reg.adminEmail);
      setPassword(reg.adminPassword);
      const fresh = await api<PublicInstitution[]>('/institutions/public', { skipTenant: true });
      setInstitutions(fresh);
      setReg({ nameAr: '', nameEn: '', type: 'university', email: '', phone: '', adminName: '', adminEmail: '', adminPassword: 'demo1234' });
    } catch (err) {
      toast(err instanceof Error ? err.message : 'فشل التسجيل', 'error');
    } finally {
      setRegLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel */}
      <section className="relative hidden overflow-hidden bg-gradient-to-br from-primary via-primary-dark to-[#2a0817] text-white lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div
          className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-accent/20 blur-3xl"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute -bottom-40 left-1/3 h-[28rem] w-[28rem] rounded-full bg-primary/40 blur-3xl"
          aria-hidden
        />
        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-accent to-amber-600 text-2xl font-extrabold text-white shadow-lg" dir="ltr">
              C
            </span>
            <div>
              <p className="text-2xl font-extrabold leading-6" dir="ltr">
                CHILMS
              </p>
              <p className="text-xs text-white/60">Learning Management Platform</p>
            </div>
          </div>
        </div>

        <div className="relative z-10 max-w-xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-bold text-accent">
            <GraduationCap size={15} />
            المؤسسة الأولى: معهد CHI — جامعة
          </span>
          <h1 className="mt-5 text-[42px] font-extrabold leading-[1.25]">
            نظام تعليمي واحد،
            <br />
            <span className="text-accent">لكل مؤسسة تعليمية</span>
          </h1>
          <p className="mt-4 text-[15px] leading-8 text-white/70">
            بنينا CHILMS كمنصة SaaS متعددة المؤسسات (Multi-Tenant): كل مؤسسة بهيكلها
            الأكاديمي الخاص ومستخدميها وثيمها، على نواة مشتركة واحدة — تبدأ بجامعة،
            وتتمدد إلى مدارس وسناتر وأكاديميات دون إعادة بناء.
          </p>

          <div className="mt-9 grid gap-4 sm:grid-cols-2">
            {FEATURES.map((f) => (
              <div key={f.title} className="rounded-2xl bg-white/[0.06] p-4 ring-1 ring-white/10 backdrop-blur-sm">
                <span className="mb-2.5 flex h-9 w-9 items-center justify-center rounded-xl bg-accent/90 text-white">
                  {f.icon}
                </span>
                <h3 className="text-sm font-bold">{f.title}</h3>
                <p className="mt-1 text-xs leading-5 text-white/60">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-xs text-white/40">
          CHILMS © 2026 — Institution-Agnostic LMS · Phase 0: CHI pilot tenant
        </p>
      </section>

      {/* Form panel */}
      <section className="flex items-center justify-center bg-surface px-4 py-10 dark:bg-surface-dark sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primary-dark text-xl font-extrabold text-accent" dir="ltr">
              C
            </span>
            <div>
              <p className="text-xl font-extrabold text-primary dark:text-white" dir="ltr">
                CHILMS
              </p>
              <p className="text-xs text-ink/50 dark:text-white/50">نظام إدارة التعلم</p>
            </div>
          </div>

          <h2 className="text-[26px] font-extrabold text-ink dark:text-white">تسجيل الدخول</h2>
          <p className="mt-1.5 text-sm text-ink/55 dark:text-white/55">
            اختر مؤسستك ثم سجّل بالبريد وكلمة المرور الخاصة بك.
          </p>

          <form onSubmit={(e) => void submit(e)} className="mt-7 space-y-4">
            <Field label="المؤسسة التعليمية">
              <div className="relative">
                <Building2 size={17} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-primary/50" />
                <Select
                  value={slug}
                  onChange={(e) => onSlugChange(e.target.value)}
                  className="pe-10"
                  aria-label="المؤسسة"
                >
                  <option value="">— دخول المنصة (للمدير العام فقط) —</option>
                  {institutions.map((i) => (
                    <option key={i.slug} value={i.slug}>
                      {i.nameAr} ({INSTITUTION_TYPE_LABELS[i.type] || i.type})
                    </option>
                  ))}
                </Select>
              </div>
            </Field>

            <Field label="البريد الإلكتروني">
              <div className="relative">
                <Mail size={17} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-primary/50" />
                <Input
                  type="email"
                  dir="ltr"
                  className="pe-10 text-left"
                  placeholder="name@institution.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </Field>

            <Field label="كلمة المرور">
              <div className="relative">
                <Lock size={17} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-primary/50" />
                <Input
                  type={showPass ? 'text' : 'password'}
                  dir="ltr"
                  className="pe-10 ps-11 text-left"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/45 hover:text-primary"
                  aria-label={showPass ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                >
                  {showPass ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </Field>

            {error && (
              <p className="rounded-xl bg-red-50 px-4 py-3 text-[13px] font-semibold text-red-700 ring-1 ring-red-200 dark:bg-red-500/10 dark:text-red-300">
                {error}
              </p>
            )}

            <Button type="submit" className="w-full py-3" disabled={loading}>
              {loading ? 'جارٍ الدخول…' : 'دخول المنصة'}
            </Button>
          </form>

          <button
            type="button"
            onClick={() => setRegisterOpen(true)}
            className="mt-4 w-full rounded-xl border border-dashed border-primary/40 px-4 py-3 text-sm font-bold text-primary transition hover:bg-primary/5 dark:hover:bg-white/5"
          >
            + سجّل مؤسستك كمؤسسة تجريبية جديدة (Self-Service)
          </button>

          {/* Demo quick access */}
          <div className="mt-8 rounded-2xl border border-primary/10 bg-white p-4 dark:border-white/10 dark:bg-white/[0.04]">
            <p className="text-[13px] font-bold text-ink/70 dark:text-white/70">
              دخول تجريبي سريع — كلمة المرور: <span className="num text-primary dark:text-accent" dir="ltr">demo1234</span>
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.label}
                  type="button"
                  onClick={() => void quickLogin(acc)}
                  disabled={loading}
                  className="rounded-full bg-primary/[0.07] px-3 py-1.5 text-xs font-semibold text-primary ring-1 ring-primary/15 transition hover:bg-primary hover:text-white disabled:opacity-50 dark:bg-white/10 dark:text-accent dark:ring-white/15"
                  title={acc.hint}
                >
                  {acc.label}
                </button>
              ))}
            </div>
            <p className="mt-3 text-[11px] leading-5 text-ink/45 dark:text-white/45">
              حسابات CHI الحالية: admin@chi.edu (مدير المؤسسة) · manager@chi.edu (مدير أكاديمي) ·
              teacher.cs@chi.edu (مدرّس حاسب) · ta@chi.edu (معيد) · omar@chi.edu (طالب) · parent@chi.edu (ولي أمر)
            </p>
          </div>
        </div>
      </section>

      {/* Self-service registration */}
      <Modal
        open={registerOpen}
        onClose={() => setRegisterOpen(false)}
        title="تسجيل مؤسسة جديدة"
        subtitle="أنشئ حساب مؤسستك التجريبي وابدأ فوراً — ستكون مدير المؤسسة الأول"
        footer={
          <>
            <Button variant="outline" onClick={() => setRegisterOpen(false)}>
              إلغاء
            </Button>
            <Button onClick={() => void submitRegister()} disabled={regLoading}>
              {regLoading ? 'جارٍ الإنشاء…' : 'إنشاء المؤسسة'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="اسم المؤسسة (عربي)">
              <Input value={reg.nameAr} onChange={(e) => setReg({ ...reg, nameAr: e.target.value })} placeholder="مثال: سنتر النور التعليمي" />
            </Field>
            <Field label="الاسم بالإنجليزية">
              <Input value={reg.nameEn} onChange={(e) => setReg({ ...reg, nameEn: e.target.value })} placeholder="AlNoor Center" dir="ltr" />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="نوع المؤسسة">
              <Select value={reg.type} onChange={(e) => setReg({ ...reg, type: e.target.value })}>
                {Object.entries(INSTITUTION_TYPE_LABELS).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="بريد المؤسسة">
              <Input type="email" dir="ltr" placeholder="info@mycenter.edu" value={reg.email} onChange={(e) => setReg({ ...reg, email: e.target.value })} />
            </Field>
          </div>
          <div className="rounded-xl bg-primary/[0.05] p-4 dark:bg-white/[0.04]">
            <p className="mb-3 text-[13px] font-bold text-primary dark:text-accent">حساب مدير المؤسسة</p>
            <div className="space-y-4">
              <Field label="اسم المدير">
                <Input value={reg.adminName} onChange={(e) => setReg({ ...reg, adminName: e.target.value })} placeholder="الاسم بالكامل" />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="البريد الإلكتروني للمدير">
                  <Input type="email" dir="ltr" placeholder="admin@mycenter.edu" value={reg.adminEmail} onChange={(e) => setReg({ ...reg, adminEmail: e.target.value })} />
                </Field>
                <Field label="كلمة المرور">
                  <Input dir="ltr" value={reg.adminPassword} onChange={(e) => setReg({ ...reg, adminPassword: e.target.value })} />
                </Field>
              </div>
            </div>
          </div>
          <p className="text-xs leading-6 text-ink/50 dark:text-white/50">
            تُنشأ المؤسسة في وضع <b>تجريبي (Trial)</b> بثيم CHI الافتراضي. بعد الدخول يمكنك بناء
            الهيكل الأكاديمي المناسب لنوع مؤسستك وإضافة المستخدمين والكورسات.
          </p>
        </div>
      </Modal>
    </div>
  );
}
