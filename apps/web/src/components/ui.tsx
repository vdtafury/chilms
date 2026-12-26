import { CheckCircle2, X, XCircle } from 'lucide-react';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
} from 'react';
import type { InstituteType, Role } from '../types';

/* ---------------- Labels ---------------- */

export const ROLE_LABELS: Record<Role, string> = {
  INSTITUTION_ADMIN: 'مدير المعهد',
  ACADEMIC_MANAGER: 'المدير الأكاديمي',
  TEACHER: 'مدرّس',
  TEACHING_ASSISTANT: 'معيد / مساعد تدريس',
  STUDENT: 'طالب',
  PARENT: 'ولي أمر',
};

export const ROLE_COLORS: Record<Role, string> = {
  INSTITUTION_ADMIN: '#7a1b3d',
  ACADEMIC_MANAGER: '#b45309',
  TEACHER: '#065f46',
  TEACHING_ASSISTANT: '#0f766e',
  STUDENT: '#1e40af',
  PARENT: '#7c3aed',
};

export const INSTITUTE_TYPE_LABELS: Record<string, string> = {
  university: 'جامعة / معهد عالٍ',
  school: 'مدرسة',
  training_center: 'مركز تدريب',
  academy: 'أكاديمية',
  institute: 'معهد',
};

export const UNIT_KIND_LABELS: Record<string, string> = {
  faculty: 'كلية',
  department: 'قسم',
  program: 'برنامج',
  semester: 'فصل دراسي',
  stage: 'مرحلة',
  grade: 'صف / سنة',
  class: 'شعبة',
  batch: 'دفعة',
  group: 'مجموعة',
  track: 'مسار',
  cohort: 'دفعة مقيدة',
};

/** Kinds offered for the institute's academic structure. */
export function kindsForType(type: InstituteType | string): string[] {
  switch (type) {
    case 'school':
      return ['stage', 'grade', 'class', 'semester', 'group'];
    case 'training_center':
      return ['track', 'batch', 'group', 'cohort'];
    case 'academy':
      return ['program', 'cohort', 'group', 'batch'];
    default: // university / institute
      return ['faculty', 'department', 'program', 'semester', 'batch', 'group'];
  }
}

/* ---------------- Toast ---------------- */

interface ToastItem {
  id: number;
  kind: 'success' | 'error';
  message: string;
}

const ToastCtx = createContext<(message: string, kind?: 'success' | 'error') => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const push = useCallback((message: string, kind: 'success' | 'error' = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, kind, message }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3600);
  }, []);

  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed bottom-5 left-5 z-[100] flex flex-col gap-2" aria-live="polite">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`animate-pop pointer-events-auto flex items-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold text-white shadow-pop ${
              t.kind === 'success' ? 'bg-success' : 'bg-red-700'
            }`}
          >
            {t.kind === 'success' ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
            {t.message}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

/* ---------------- Buttons & forms ---------------- */

type BtnVariant = 'primary' | 'accent' | 'outline' | 'ghost' | 'danger';

const BTN_STYLES: Record<BtnVariant, string> = {
  primary:
    'bg-gradient-to-b from-primary to-primary-dark text-white shadow-[0_8px_20px_-6px_rgb(122_27_61_/_0.5),inset_0_1px_0_rgb(255_255_255_/_0.3)] hover:brightness-110 active:scale-[0.98]',
  accent:
    'bg-gradient-to-b from-accent to-[#e07d00] text-ink shadow-[0_8px_20px_-6px_rgb(244_142_6_/_0.45),inset_0_1px_0_rgb(255_255_255_/_0.45)] hover:brightness-105 active:scale-[0.98]',
  outline:
    'border border-white/70 bg-white/60 text-ink backdrop-blur-md shadow-[inset_0_1px_0_rgb(255_255_255_/_0.8)] hover:border-primary/40 hover:bg-white/85 hover:text-primary dark:border-white/15 dark:bg-white/[0.06] dark:text-white dark:hover:border-accent/50 dark:hover:bg-white/[0.12]',
  ghost:
    'text-ink/75 hover:bg-white/60 hover:text-primary dark:text-white/75 dark:hover:bg-white/10 dark:hover:text-accent',
  danger:
    'bg-gradient-to-b from-red-600 to-red-700 text-white shadow-[0_8px_20px_-6px_rgb(220_38_38_/_0.45),inset_0_1px_0_rgb(255_255_255_/_0.25)] hover:brightness-110 active:scale-[0.98]',
};

export function Button({
  variant = 'primary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant }) {
  return (
    <button
      className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-all duration-200 disabled:pointer-events-none disabled:opacity-50 ${BTN_STYLES[variant]} ${className}`}
      {...props}
    />
  );
}

export function Field({
  label,
  hint,
  children,
  className = '',
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-[13px] font-bold text-ink/85 dark:text-white/85">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs leading-5 text-ink/60 dark:text-white/60">{hint}</span>}
    </label>
  );
}

const INPUT_CLS =
  'glass-input min-h-[44px] w-full rounded-xl px-3.5 py-2.5 text-sm text-ink placeholder:text-ink/40 outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/20 dark:text-white dark:placeholder:text-white/40';

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${INPUT_CLS} ${props.className || ''}`} />;
}

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`${INPUT_CLS} ${props.className || ''}`} />;
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`${INPUT_CLS} ${props.className || ''}`} />;
}

/* ---------------- Badges / chips ---------------- */

export function Badge({
  children,
  color = '#7a1b3d',
  className = '',
}: {
  children: ReactNode;
  color?: string;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold ring-1 ring-inset ${className}`}
      style={{ backgroundColor: `${color}14`, color, ['--tw-ring-color' as string]: `${color}40` }}
    >
      {children}
    </span>
  );
}

export function RoleBadge({ role }: { role: Role }) {
  return <Badge color={ROLE_COLORS[role] || '#7a1b3d'}>{ROLE_LABELS[role] || role}</Badge>;
}

/* ---------------- Avatar ---------------- */

const AVATAR_COLORS = ['#7a1b3d', '#b45309', '#065f46', '#1e40af', '#7c2d12', '#581c87', '#0f766e', '#9d174d'];
export function avatarColor(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length];
}

export function Avatar({
  name,
  size = 40,
  color,
  className = '',
}: {
  name: string;
  size?: number;
  color?: string;
  className?: string;
}) {
  const initials = name
    .replace(/^(د\.|د |م\.|أ\.د\.|أ\.)\s*/, '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('');
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white ${className}`}
      style={{
        width: size,
        height: size,
        backgroundColor: color || avatarColor(name),
        fontSize: Math.max(12, size * 0.36),
      }}
      aria-label={name}
    >
      {initials || '?'}
    </span>
  );
}

/* ---------------- Panels & metrics ---------------- */

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`glass-card rounded-2xl ${className}`}>
      {children}
    </div>
  );
}

/**
 * A single metric: label, value, optional hint with a frosted tinted icon badge.
 */
export function StatCard({
  icon,
  label,
  value,
  hint,
  color = '#7a1b3d',
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  hint?: string;
  color?: string;
}) {
  return (
    <Card className="p-4 hover:-translate-y-0.5 sm:p-5">
      <div className="flex items-start gap-3.5">
        <span
          className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl backdrop-blur-md"
          style={{
            backgroundColor: `${color}18`,
            color,
            boxShadow: `inset 0 1px 0 ${color}25`,
          }}
          aria-hidden
        >
          {icon}
        </span>
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-ink/65 dark:text-white/65">{label}</p>
          <p className="num mt-0.5 text-[24px] font-bold leading-8 text-ink dark:text-white">{value}</p>
          {hint && <p className="mt-0.5 text-xs leading-5 text-ink/55 dark:text-white/55">{hint}</p>}
        </div>
      </div>
    </Card>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-3 border-b border-ink/10 pb-4 dark:border-white/10">
      <div>
        <h1 className="text-[22px] font-bold leading-8 text-ink dark:text-white">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-ink/65 dark:text-white/65">{subtitle}</p>}
      </div>
      {actions}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  desc,
  action,
}: {
  icon: ReactNode;
  title: string;
  desc?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-ink/20 bg-white/50 px-6 py-12 text-center dark:border-white/15 dark:bg-white/[0.02]">
      <span className="mb-3 text-ink/35 dark:text-white/35" aria-hidden>
        {icon}
      </span>
      <h3 className="text-base font-bold text-ink dark:text-white">{title}</h3>
      {desc && <p className="mt-1.5 max-w-md text-sm leading-6 text-ink/60 dark:text-white/60">{desc}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ProgressBar({ value, color = '#7a1b3d', className = '' }: { value: number; color?: string; className?: string }) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <span className={`block h-1.5 overflow-hidden rounded-full bg-ink/10 dark:bg-white/10 ${className}`}>
      <span
        className="block h-full rounded-full transition-[width] duration-300"
        style={{ width: `${pct}%`, backgroundColor: color }}
      />
    </span>
  );
}

/* ---------------- Modal ---------------- */

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center p-0 sm:items-center sm:p-4" dir="rtl">
      <button
        aria-label="إغلاق"
        className="absolute inset-0 bg-ink/40 backdrop-blur-md transition-opacity"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`glass-modal animate-pop relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl ${
          wide ? 'sm:max-w-3xl' : 'sm:max-w-lg'
        }`}
      >
        <div className="flex items-start justify-between gap-3 border-b border-ink/10 px-5 py-4 dark:border-white/10">
          <div>
            <h2 className="text-base font-bold text-ink dark:text-white">{title}</h2>
            {subtitle && <p className="mt-0.5 text-[13px] text-ink/60 dark:text-white/60">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-ink/60 transition-colors hover:bg-ink/[0.06] hover:text-ink dark:text-white/60 dark:hover:text-white"
            aria-label="إغلاق النافذة"
          >
            <X size={19} />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-5">{children}</div>
        {footer && (
          <div className="flex items-center justify-end gap-2 border-t border-ink/10 px-5 py-4 dark:border-white/10">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function ConfirmModal({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'نعم، متأكد',
  loading = false,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  loading?: boolean;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            إلغاء
          </Button>
          <Button variant="danger" onClick={onConfirm} disabled={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p className="text-sm leading-7 text-ink/75 dark:text-white/75">{message}</p>
    </Modal>
  );
}

/* ---------------- Loading & data fetching ---------------- */

export function LoadingCenter({ text = 'جارٍ التحميل…' }: { text?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-ink/60 dark:text-white/60" role="status" aria-live="polite">
      <span className="h-8 w-8 animate-spin rounded-full border-[3px] border-primary/15 border-t-primary" />
      <p className="text-sm font-medium">{text}</p>
    </div>
  );
}

export function useAsync<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(() => {
    setLoading(true);
    setError(null);
    return fn()
      .then((d) => {
        setData(d);
        return d;
      })
      .catch((e: Error) => {
        setError(e.message);
        throw e;
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    void run().catch(() => {});
  }, [run]);

  return { data, loading, error, reload: run, setData };
}
