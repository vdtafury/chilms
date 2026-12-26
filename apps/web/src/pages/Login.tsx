import {
  ArrowRight,
  Briefcase,
  CircuitBoard,
  Code,
  ExternalLink,
  Eye,
  EyeOff,
  GraduationCap,
  HardHat,
  Lock,
  Mail,
  MapPin,
  Sparkles,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth/AuthContext';
import { Button, Field, Input, Select } from '../components/ui';
import { applyTheme } from '../theme';
import type { PublicInstitution } from '../types';

const DEMO_ACCOUNTS: Array<{ label: string; email: string; slug?: string; hint: string }> = [
  { label: 'مدير المنصة', email: 'super@chilms.io', hint: 'PLATFORM_SUPER_ADMIN' },
  { label: 'مدير المعهد', email: 'admin@chi.edu', slug: 'chi', hint: 'Institution Admin — CHI' },
  { label: 'المدير الأكاديمي', email: 'manager@chi.edu', slug: 'chi', hint: 'Academic Manager' },
  { label: 'مدرّس الحاسب', email: 'teacher.cs@chi.edu', slug: 'chi', hint: 'Teacher — CS' },
  { label: 'معيد', email: 'ta@chi.edu', slug: 'chi', hint: 'Teaching Assistant' },
  { label: 'طالب', email: 'omar@chi.edu', slug: 'chi', hint: 'Student — عمر حسان' },
  { label: 'ولي أمر', email: 'parent@chi.edu', slug: 'chi', hint: 'Parent — هاني حسان' },
];

const DIVISION_ROWS = [
  {
    icon: <HardHat size={20} />,
    color: '#eab830',
    name: 'شعبة الهندسة',
    desc: 'مدنية · معمارية · حاسبات وإلكترونيات',
    years: '5 سنوات',
  },
  {
    icon: <Code size={20} />,
    color: '#00c451',
    name: 'شعبة الحاسبات والمعلومات',
    desc: 'علوم الحاسب ومساراتها الحديثة',
    years: '4 سنوات',
  },
  {
    icon: <Briefcase size={20} />,
    color: '#d80089',
    name: 'شعبة إدارة الأعمال ونظم المعلومات',
    desc: 'بالعربية وبالإنجليزية',
    years: '4 سنوات',
  },
];

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [institutions, setInstitutions] = useState<PublicInstitution[]>([]);
  const [slug, setSlug] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('demo1234');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) navigate('/app/dashboard', { replace: true });
  }, [user, navigate]);

  useEffect(() => {
    document.title = 'بوابة طلاب معهد القاهرة العالي | تسجيل الدخول';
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

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      {/* Institute brand panel */}
      <section className="relative hidden overflow-hidden bg-gradient-to-br from-primary via-primary-dark to-[#2a0817] text-white lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-accent/20 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -bottom-40 left-1/3 h-[28rem] w-[28rem] rounded-full bg-primary/40 blur-3xl" aria-hidden />
        <span className="pointer-events-none absolute bottom-24 left-4 select-none text-[150px] font-extrabold leading-none text-white/[0.05]" dir="ltr" aria-hidden>
          CHI
        </span>

        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-accent to-amber-600 text-2xl font-extrabold text-white shadow-lg" dir="ltr">
              C
            </span>
            <div>
              <p className="text-xl font-extrabold leading-6">معهد القاهرة العالي</p>
              <p className="text-[11px] text-white/60" dir="ltr">
                Cairo Higher Institute · CHI
              </p>
            </div>
          </div>
        </div>

        <div className="relative z-10 max-w-xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-bold text-accent ring-1 ring-white/15">
            <GraduationCap size={15} />
            منذ عام 1995 · التجمع الأول — القاهرة الجديدة
          </span>
          <h1 className="mt-5 text-[36px] font-extrabold leading-[1.3]">
            للهندسة وعلوم الحاسب
            <br />
            <span className="text-accent">والإدارة</span>
          </h1>
          <p className="mt-3 text-lg font-bold text-white/85">بداية الطريق لسوق العمل الفعلي</p>
          <p className="mt-3 text-[15px] leading-8 text-white/70">
            ثلاث شعب دراسية بنظام الساعات المعتمدة تمنح درجة البكالوريوس بدرجات معادلة من المجلس
            الأعلى للجامعات — هذه بوابتك الرقمية لموادك الدراسية وواجباتك ودرجاتك ومكتبة المعهد.
          </p>

          <div className="mt-8 space-y-3">
            {DIVISION_ROWS.map((d) => (
              <div key={d.name} className="flex items-center gap-3.5 rounded-2xl bg-white/[0.06] p-3.5 ring-1 ring-white/10 backdrop-blur-sm">
                <span
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white shadow-md"
                  style={{ background: `linear-gradient(135deg, ${d.color}, ${d.color}bb)` }}
                >
                  {d.icon}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-extrabold leading-snug">{d.name}</p>
                  <p className="truncate text-xs text-white/60">{d.desc}</p>
                </div>
                <span className="num shrink-0 rounded-full bg-black/25 px-2.5 py-1 text-[11px] font-bold">{d.years}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 text-xs text-white/45">
          <span className="flex items-center gap-1.5">
            <MapPin size={13} />
            قطعة (2) – مركز خدمات البنفسج (2) – التجمع الأول
          </span>
          <span dir="ltr">info@chi.edu.eg</span>
        </div>
      </section>

      {/* Form panel */}
      <section className="flex items-center justify-center bg-surface px-4 py-10 dark:bg-surface-dark sm:px-8">
        <div className="w-full max-w-md">
          <Link
            to="/"
            className="mb-6 inline-flex items-center gap-1.5 text-[13px] font-bold text-primary transition hover:underline dark:text-accent"
          >
            <ArrowRight size={15} />
            العودة إلى الصفحة الرئيسية للمعهد
          </Link>

          <div className="mb-6 flex items-center gap-3 lg:hidden">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primary-dark text-xl font-extrabold text-accent" dir="ltr">
              C
            </span>
            <div>
              <p className="text-lg font-extrabold leading-6 text-primary dark:text-white">معهد القاهرة العالي</p>
              <p className="text-[11px] text-ink/50 dark:text-white/50">للهندسة وعلوم الحاسب والإدارة</p>
            </div>
          </div>

          <h2 className="text-[26px] font-extrabold text-ink dark:text-white">بوابة طلاب المعهد</h2>
          <p className="mt-1.5 text-sm leading-7 text-ink/55 dark:text-white/55">
            سجّل دخولك بحسابك الأكاديمي لمتابعة موادك وواجباتك ودرجاتك وكتب مكتبة المعهد.
          </p>

          <form onSubmit={(e) => void submit(e)} className="mt-7 space-y-4">
            <Field label="الدخول إلى">
              <div className="relative">
                <GraduationCap size={17} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-primary/50" />
                <Select value={slug} onChange={(e) => onSlugChange(e.target.value)} className="pe-10" aria-label="الجهة">
                  <option value="">— حساب إدارة المنصة —</option>
                  {institutions.map((i) => (
                    <option key={i.slug} value={i.slug}>
                      {i.nameAr}
                    </option>
                  ))}
                </Select>
              </div>
            </Field>

            <Field label="البريد الإلكتروني الأكاديمي">
              <div className="relative">
                <Mail size={17} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-primary/50" />
                <Input
                  type="email"
                  dir="ltr"
                  className="pe-10 text-left"
                  placeholder="name@chi.edu.eg"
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
              <GraduationCap size={17} />
              {loading ? 'جارٍ الدخول…' : 'دخول بوابة المعهد'}
            </Button>
          </form>

          <a
            href="https://apps.chi.edu.eg/chiapplicant/"
            target="_blank"
            rel="noreferrer"
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-primary/40 px-4 py-3 text-sm font-bold text-primary transition hover:bg-primary/5 dark:text-accent dark:hover:bg-white/5"
          >
            <Sparkles size={16} />
            طالب جديد؟ طلب الالتحاق بالمعهد
            <ExternalLink size={14} className="opacity-60" />
          </a>

          {/* Demo quick access */}
          <div className="mt-8 rounded-2xl border border-primary/10 bg-white p-4 dark:border-white/10 dark:bg-white/[0.04]">
            <p className="text-[13px] font-bold text-ink/70 dark:text-white/70">
              حسابات تجريبية لاستكشاف البوابة — كلمة المرور: <span className="num text-primary dark:text-accent" dir="ltr">demo1234</span>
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
              <CircuitBoard size={12} className="ms-0.5 inline text-primary/50" />
              حسابات طلاب وهيئة تدريس المعهد التجريبية: <span dir="ltr">admin@chi.edu</span> (إدارة) ·{' '}
              <span dir="ltr">teacher.cs@chi.edu</span> (مدرّس) · <span dir="ltr">omar@chi.edu</span> (طالب) ·{' '}
              <span dir="ltr">parent@chi.edu</span> (ولي أمر)
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
