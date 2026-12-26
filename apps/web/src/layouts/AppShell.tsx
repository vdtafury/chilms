import {
  BarChart3,
  Bell,
  Building2,
  ClipboardList,
  GraduationCap,
  LayoutDashboard,
  Library,
  LogOut,
  Menu,
  Moon,
  Network,
  Settings,
  Sun,
  Users,
} from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth/AuthContext';
import { Avatar, ROLE_LABELS } from '../components/ui';
import { applyTheme, CHI_THEME } from '../theme';
import type { Institution } from '../types';

interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
}

function navForRole(role: string, tenantId: number | null = null): NavItem[] {
  const dash = { to: '/app/dashboard', label: 'الرئيسية', icon: <LayoutDashboard size={19} /> };
  const notif = { to: '/app/notifications', label: 'الإشعارات', icon: <Bell size={19} /> };
  const structure = { to: '/app/structure', label: 'الهيكل الأكاديمي', icon: <Network size={19} /> };
  const users = { to: '/app/users', label: 'المستخدمون', icon: <Users size={19} /> };
  const courses = { to: '/app/courses', label: 'الكورسات', icon: <GraduationCap size={19} /> };
  const assignments = { to: '/app/assignments', label: 'الواجبات والتصحيح', icon: <ClipboardList size={19} /> };
  const library = { to: '/app/library', label: 'المكتبة', icon: <Library size={19} /> };
  const reports = { to: '/app/reports', label: 'التقارير والتحليلات', icon: <BarChart3 size={19} /> };
  const settings = { to: '/app/settings', label: 'إعدادات المؤسسة', icon: <Settings size={19} /> };
  const institutions = { to: '/app/institutions', label: 'المؤسسات الشريكة', icon: <Building2 size={19} /> };

  switch (role) {
    case 'PLATFORM_SUPER_ADMIN':
      // Acting inside a selected tenant — full institution-admin navigation.
      return tenantId ? [dash, institutions, structure, users, courses, assignments, library, reports, settings, notif] : [dash, institutions, notif];
    case 'INSTITUTION_ADMIN':
      return [dash, structure, users, courses, assignments, library, reports, settings, notif];
    case 'ACADEMIC_MANAGER':
      return [dash, structure, users, courses, assignments, library, reports, notif];
    case 'TEACHER':
    case 'TEACHING_ASSISTANT':
      return [
        dash,
        { ...courses, label: 'كورساتي' },
        assignments,
        library,
        notif,
      ];
    case 'STUDENT':
      return [
        dash,
        { ...courses, label: 'كورساتي' },
        { ...assignments, label: 'واجباتي' },
        { to: '/app/grades', label: 'درجاتي', icon: <BarChart3 size={19} /> },
        library,
        notif,
      ];
    case 'PARENT':
      return [dash, { to: '/app/grades', label: 'متابعة الأبناء', icon: <Users size={19} /> }, notif];
    default:
      return [dash, notif];
  }
}

export default function AppShell() {
  const { user, institution, logout, tenantId, selectTenant } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dark, setDark] = useState(() => localStorage.getItem('chilms_dark') === '1');
  const [unread, setUnread] = useState(0);
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('chilms_dark', dark ? '1' : '0');
  }, [dark]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    let alive = true;
    const load = () =>
      api<{ unreadCount: number }>('/notifications')
        .then((d) => alive && setUnread(d.unreadCount))
        .catch(() => {});
    load();
    const t = setInterval(load, 45000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [location.pathname]);

  useEffect(() => {
    if (user?.role === 'PLATFORM_SUPER_ADMIN') {
      api<Institution[]>('/institutions')
        .then(setInstitutions)
        .catch(() => {});
    }
  }, [user?.role]);

  // Super admin: entering a tenant applies its branding.
  useEffect(() => {
    if (user?.role === 'PLATFORM_SUPER_ADMIN' && tenantId) {
      const inst = institutions.find((i) => i.id === tenantId);
      if (inst?.theme) applyTheme(inst.theme);
    }
    if (user?.role === 'PLATFORM_SUPER_ADMIN' && !tenantId) applyTheme(CHI_THEME);
  }, [tenantId, institutions, user?.role]);

  if (!user) return null;
  const items = navForRole(user.role, user.role === 'PLATFORM_SUPER_ADMIN' ? tenantId : null);

  const activeTenant =
    user.role === 'PLATFORM_SUPER_ADMIN'
      ? institutions.find((i) => i.id === tenantId) || null
      : institution;
  const isCHI = activeTenant?.slug === 'chi';
  const brandTitle = isCHI ? 'معهد القاهرة العالي' : activeTenant ? activeTenant.nameAr : 'CHILMS';
  const brandSubtitle = isCHI
    ? 'للهندسة وعلوم الحاسب والإدارة'
    : activeTenant
      ? ROLE_LABELS[user.role]
      : 'منصة CHILMS العامة';

  const sidebar = (
    <div className="flex h-full flex-col">
      {/* Brand */}
      <div className="flex items-center gap-3 px-5 pb-4 pt-5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent text-lg font-extrabold text-ink" dir="ltr" aria-hidden>
          C
        </span>
        <div className="min-w-0">
          <p className="truncate text-[15px] font-bold leading-5 text-white">{brandTitle}</p>
          <p className="truncate text-[11px] leading-4 text-white/60">{brandSubtitle}</p>
        </div>
      </div>
      <div className="mx-5 border-t border-white/10" />

      <nav aria-label="التنقل الرئيسي" className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex min-h-[42px] items-center gap-3 rounded-lg border-s-[3px] px-3 py-2 text-sm font-semibold transition-colors ${
                isActive
                  ? 'border-accent bg-white/10 text-white'
                  : 'border-transparent text-white/70 hover:bg-white/5 hover:text-white'
              }`
            }
          >
            {item.icon}
            {item.label}
            {item.to === '/app/notifications' && unread > 0 && (
              <span className="num ms-auto flex h-5 min-w-5 items-center justify-center rounded-md bg-red-600 px-1 text-[11px] font-bold text-white">
                {unread}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-white/10 px-4 py-3.5">
        <div className="flex items-center gap-3">
          <Avatar name={user.fullName} size={38} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-white">{user.fullName}</p>
            <p className="truncate text-[11px] text-white/60">
              {ROLE_LABELS[user.role]} · <span dir="ltr">{user.email}</span>
            </p>
          </div>
          <button
            onClick={() => {
              logout();
              navigate('/login');
            }}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-white/60 transition-colors hover:bg-white/10 hover:text-white"
            title="تسجيل الخروج"
            aria-label="تسجيل الخروج"
          >
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-surface dark:bg-surface-dark">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:right-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-white"
      >
        تخطَّ إلى المحتوى الرئيسي
      </a>

      {/* Sidebar — desktop */}
      <aside className="fixed inset-y-0 right-0 z-40 hidden w-[268px] bg-primary-dark lg:block">
        {sidebar}
      </aside>

      {/* Sidebar — mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button aria-label="إغلاق" className="absolute inset-0 bg-ink/60" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 right-0 w-[280px] bg-primary-dark">
            {sidebar}
          </aside>
        </div>
      )}

      <div className="lg:pe-[268px]">
        {/* Topbar */}
        <header className="sticky top-0 z-30 border-b border-ink/10 bg-surface dark:border-white/10 dark:bg-surface-dark">
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
            <button
              className="flex h-11 w-11 items-center justify-center rounded-lg text-ink/70 transition-colors hover:bg-ink/[0.06] lg:hidden dark:text-white/70"
              onClick={() => setMobileOpen(true)}
              aria-label="فتح القائمة"
            >
              <Menu size={20} />
            </button>

            {user.role === 'PLATFORM_SUPER_ADMIN' && (
              <label className="flex items-center gap-2 text-sm">
                <span className="hidden font-semibold text-ink/65 sm:block dark:text-white/65">
                  العمل داخل مؤسسة:
                </span>
                <select
                  value={tenantId ? String(tenantId) : ''}
                  onChange={(e) => selectTenant(e.target.value ? Number(e.target.value) : null)}
                  className="min-h-[42px] max-w-[230px] rounded-lg border border-ink/20 bg-white px-3 py-2 text-sm font-semibold text-ink outline-none focus:border-primary dark:border-white/20 dark:bg-white/[0.06] dark:text-white"
                  aria-label="اختيار المؤسسة للعمل داخلها"
                >
                  <option value="">— المنصة كاملة —</option>
                  {institutions.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.nameAr}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <div className="ms-auto flex items-center gap-1">
              <button
                onClick={() => setDark((d) => !d)}
                className="flex h-11 w-11 items-center justify-center rounded-lg text-ink/70 transition-colors hover:bg-ink/[0.06] hover:text-primary dark:text-white/70 dark:hover:text-accent"
                aria-label={dark ? 'التبديل إلى الوضع النهاري' : 'التبديل إلى الوضع الليلي'}
                title={dark ? 'الوضع النهاري' : 'الوضع الليلي'}
              >
                {dark ? <Sun size={19} /> : <Moon size={19} />}
              </button>
              <Link
                to="/app/notifications"
                className="relative flex h-11 w-11 items-center justify-center rounded-lg text-ink/70 transition-colors hover:bg-ink/[0.06] hover:text-primary dark:text-white/70 dark:hover:text-accent"
                aria-label={unread ? `الإشعارات، ${unread} غير مقروء` : 'الإشعارات'}
              >
                <Bell size={19} />
                {unread > 0 && (
                  <span className="num absolute -top-0.5 -left-0.5 flex h-5 min-w-5 items-center justify-center rounded-md bg-red-600 px-1 text-[11px] font-bold text-white">
                    {unread}
                  </span>
                )}
              </Link>
            </div>
          </div>
        </header>

        <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-[1180px] px-4 py-6 outline-none sm:px-6 sm:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
