import { Eye, EyeOff, GraduationCap, Lock, Mail } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth/AuthContext';
import { Button, Field, Input, Select } from '../components/ui';
import { applyTheme } from '../theme';
import type { PublicInstitution } from '../types';

/**
 * LMS entry point: a single, simple sign-in card.
 * The institute logo is served from `apps/web/public/logo.png`;
 * if the file is missing, a plain monogram badge is shown instead.
 */

const DEMO_ACCOUNTS: Array<{ label: string; email: string; slug?: string; hint: string }> = [
  { label: 'مدير المنصة', email: 'super@chilms.io', hint: 'PLATFORM_SUPER_ADMIN' },
  { label: 'مدير المعهد', email: 'admin@chi.edu', slug: 'chi', hint: 'Institution Admin — CHI' },
  { label: 'المدير الأكاديمي', email: 'manager@chi.edu', slug: 'chi', hint: 'Academic Manager' },
  { label: 'مدرّس الحاسب', email: 'teacher.cs@chi.edu', slug: 'chi', hint: 'Teacher — CS' },
  { label: 'معيد', email: 'ta@chi.edu', slug: 'chi', hint: 'Teaching Assistant' },
  { label: 'طالب', email: 'omar@chi.edu', slug: 'chi', hint: 'Student — عمر حسان' },
  { label: 'ولي أمر', email: 'parent@chi.edu', slug: 'chi', hint: 'Parent — هاني حسان' },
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
  const [logoOk, setLogoOk] = useState(true);

  useEffect(() => {
    if (user) navigate('/app/dashboard', { replace: true });
  }, [user, navigate]);

  useEffect(() => {
    document.title = 'تسجيل الدخول | بوابة طلاب المعهد';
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

  const selected = institutions.find((i) => i.slug === slug);

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-4 py-10 dark:bg-surface-dark">
      <div className="w-full max-w-[400px]">
        <div className="rounded-xl border border-ink/10 bg-white p-6 sm:p-8 dark:border-white/10 dark:bg-white/[0.04]">
          {/* Logo */}
          <div className="mb-5 flex justify-center">
            {logoOk ? (
              <img
                src="/logo.png"
                alt="شعار المعهد"
                className="h-20 w-auto object-contain"
                onError={() => setLogoOk(false)}
              />
            ) : (
              <span
                className="flex h-16 w-16 items-center justify-center rounded-lg bg-primary text-3xl font-extrabold text-accent"
                dir="ltr"
                aria-hidden
              >
                C
              </span>
            )}
          </div>

          <h1 className="text-center text-lg font-bold leading-7 text-ink dark:text-white">
            {selected ? selected.nameAr : 'نظام إدارة التعلم'}
          </h1>
          <p className="mt-1 text-center text-sm text-ink/55 dark:text-white/55">
            سجّل دخولك للوصول إلى موادك الدراسية والواجبات ودرجاتك
          </p>

          <form onSubmit={(e) => void submit(e)} className="mt-6 space-y-4">
            <Field label="المؤسسة">
              <div className="relative">
                <GraduationCap
                  size={17}
                  className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-primary/50"
                  aria-hidden
                />
                <Select
                  value={slug}
                  onChange={(e) => onSlugChange(e.target.value)}
                  className="pe-10"
                  aria-label="المؤسسة"
                >
                  <option value="">— حساب إدارة المنصة —</option>
                  {institutions.map((i) => (
                    <option key={i.slug} value={i.slug}>
                      {i.nameAr}
                    </option>
                  ))}
                </Select>
              </div>
            </Field>

            <Field label="البريد الإلكتروني">
              <div className="relative">
                <Mail
                  size={17}
                  className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-primary/50"
                  aria-hidden
                />
                <Input
                  type="email"
                  dir="ltr"
                  className="pe-10 text-left"
                  placeholder="name@chi.edu.eg"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </Field>

            <Field label="كلمة المرور">
              <div className="relative">
                <Lock
                  size={17}
                  className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-primary/50"
                  aria-hidden
                />
                <Input
                  type={showPass ? 'text' : 'password'}
                  dir="ltr"
                  className="pe-10 ps-11 text-left"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  className="absolute left-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-ink/45 transition-colors hover:text-primary"
                  aria-label={showPass ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                >
                  {showPass ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </Field>

            {error && (
              <p
                role="alert"
                className="rounded-lg bg-red-50 px-4 py-3 text-[13px] font-semibold text-red-700 ring-1 ring-red-200 dark:bg-red-500/10 dark:text-red-300"
              >
                {error}
              </p>
            )}

            <Button type="submit" className="w-full py-3" disabled={loading}>
              {loading ? 'جارٍ الدخول…' : 'دخول'}
            </Button>
          </form>

          {/* Demo quick access */}
          <div className="mt-6 border-t border-ink/10 pt-5 dark:border-white/10">
            <p className="text-center text-[13px] font-semibold text-ink/60 dark:text-white/60">
              دخول تجريبي سريع — كلمة المرور:{' '}
              <span className="num text-primary dark:text-accent" dir="ltr">
                demo1234
              </span>
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-1.5">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.label}
                  type="button"
                  onClick={() => void quickLogin(acc)}
                  disabled={loading}
                  className="min-h-[36px] rounded-full bg-primary/[0.07] px-3.5 py-1.5 text-xs font-semibold text-primary ring-1 ring-primary/15 transition hover:bg-primary hover:text-white disabled:opacity-50 dark:bg-white/10 dark:text-accent dark:ring-white/15"
                  title={acc.hint}
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <p className="mt-4 text-center text-xs text-ink/45 dark:text-white/45">
          {selected ? selected.nameAr : 'نظام إدارة التعلم'} — جميع الحقوق محفوظة ©{' '}
          <span className="num">2026</span>
        </p>
      </div>
    </div>
  );
}
