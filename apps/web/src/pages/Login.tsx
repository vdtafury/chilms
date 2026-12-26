import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth/AuthContext';
import { Button, Card, Field, Input } from '../components/ui';
import { applyTheme } from '../theme';
import type { Institute } from '../types';

/**
 * LMS entry point: a single, simple sign-in card.
 * The institute logo is served from `apps/web/public/logo.png`;
 * if the file is missing, a plain monogram badge is shown instead.
 */

const DEMO_ACCOUNTS: Array<{ label: string; email: string; hint: string }> = [
  { label: 'مدير المعهد', email: 'admin@chi.edu', hint: 'Institution Admin' },
  { label: 'المدير الأكاديمي', email: 'manager@chi.edu', hint: 'Academic Manager' },
  { label: 'مدرّس الحاسب', email: 'teacher.cs@chi.edu', hint: 'Teacher — CS' },
  { label: 'معيد', email: 'ta@chi.edu', hint: 'Teaching Assistant' },
  { label: 'طالب', email: 'omar@chi.edu', hint: 'Student — عمر حسان' },
  { label: 'ولي أمر', email: 'parent@chi.edu', hint: 'Parent — هاني حسان' },
];

const SHOW_DEMO_LOGIN = import.meta.env.VITE_DISABLE_DEMO_LOGIN !== 'true';

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [institute, setInstitute] = useState<Institute | null>(null);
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
    api<Institute>('/institute')
      .then((inst) => {
        setInstitute(inst);
        if (inst?.theme) applyTheme(inst.theme);
      })
      .catch(() => {});
  }, []);

  const submit = async (e?: React.FormEvent, overrideEmail?: string) => {
    e?.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(overrideEmail || email, password);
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
    void submit(undefined, acc.email);
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-[420px]">
        <Card className="p-6 sm:p-8">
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
            {institute ? institute.nameAr : 'نظام إدارة التعلم'}
          </h1>
          <p className="mt-1 text-center text-sm text-ink/55 dark:text-white/55">
            سجّل دخولك للوصول إلى موادك الدراسية والواجبات ودرجاتك
          </p>

          <form onSubmit={(e) => void submit(e)} className="mt-6 space-y-4">
            <Field label="البريد الإلكتروني">
              <div className="relative">
                <Mail
                  size={17}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-primary/50 dark:text-accent/70"
                  aria-hidden
                />
                <Input
                  type="email"
                  dir="ltr"
                  className="pl-10 text-left"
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
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-primary/50 dark:text-accent/70"
                  aria-hidden
                />
                <Input
                  type={showPass ? 'text' : 'password'}
                  dir="ltr"
                  className="pl-10 pr-11 text-left"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-ink/45 transition-colors hover:text-primary dark:text-white/50 dark:hover:text-accent"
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

          {/* Demo quick access (disable in production via VITE_DISABLE_DEMO_LOGIN=true) */}
          {SHOW_DEMO_LOGIN && (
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
                    className="min-h-[36px] rounded-full bg-primary/[0.08] px-3.5 py-1.5 text-xs font-semibold text-primary ring-1 ring-primary/15 transition hover:bg-primary hover:text-white disabled:opacity-50 dark:bg-white/10 dark:text-accent dark:ring-white/15"
                    title={acc.hint}
                  >
                    {acc.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </Card>

        <p className="mt-4 text-center text-xs text-ink/45 dark:text-white/45">
          {institute ? institute.nameAr : 'نظام إدارة التعلم'} — جميع الحقوق محفوظة ©{' '}
          <span className="num">2026</span>
        </p>
      </div>
    </div>
  );
}
