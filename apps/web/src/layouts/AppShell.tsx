import {
  BarChart3,
  Bell,
  BookOpen,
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
  X,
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
  switch (role) {
    case 'PLATFORM_SUPER_ADMIN':
      if (tenantId) {
        // Acting inside a selected tenant — full institution-admin navigation.
        return [
          dash,
          { to: '/app/institutions', label: 'المؤسسات الشريكة', icon: <Building2 size={19} /> },
          { to: '/app/structure', label: 'الهيكل الأكاديمي', icon: <Network size={19} /> },
          { to: '/app/users', label: 'المستخدمون', icon: <Users size={19} /> },
          { to: '/app/courses', label: 'الكورسات', icon: <GraduationCap size={19} /> },
          { to: '/app/assignments', label: 'الواجبات والتصحيح', icon: <ClipboardList size={19} /> },
          { to: '/app/library', label: 'المكتبة', icon: <Library size={19} /> },
          { to: '/app/reports', label: 'التقارير والتحليلات', icon: <BarChart3 size={19} /> },
          { to: '/app/settings', label: 'إعدادات المؤسسة', icon: <Settings size={19} /> },
          notif,
        ];
      }
      return [dash, { to: '/app/institutions', label: 'المؤسسات الشريكة', icon: <Building2 size={19} /> }, notif];
    case 'INSTITUTION_ADMIN':
      return [
        dash,
        { to: '/app/structure', label: 'الهيكل الأكاديمي', icon: <Network size={19} /> },
        { to: '/app/users', label: 'المستخدمون', icon: <Users size={19} /> },
        { to: '/app/courses', label: 'الكورسات', icon: <GraduationCap size={19} /> },
        { to: '/app/assignments', label: 'الواجبات والتصحيح', icon: <ClipboardList size={19} /> },
        { to: '/app/library', label: 'المكتبة', icon: <Library size={19} /> },
        { to: '/app/reports', label: 'التقارير والتحليلات', icon: <BarChart3 size={19} /> },
        { to: '/app/settings', label: 'إعدادات المؤسسة', icon: <Settings size={19} /> },
        notif,
      ];
    case 'ACADEMIC_MANAGER':
      return [
        dash,
        { to: '/app/structure', label: 'الهيكل الأكاديمي', icon: <Network size={19} /> },
        { to: '/app/users', label: 'المستخدمون', icon: <Users size={19} /> },
        { to: '/app/courses', label: 'الكورسات', icon: <GraduationCap size={19} /> },
        { to: '/app/assignments', label: 'الواجبات والتصحيح', icon: <ClipboardList size={19} /> },
        { to: '/app/library', label: 'المكتبة', icon: <Library size={19} /> },
        { to: '/app/reports', label: 'التقارير والتحليلات', icon: <BarChart3 size={19} /> },
        notif,
      ];
    case 'TEACHER':
    case 'TEACHING_ASSISTANT':
      return [
        dash,
        { to: '/app/courses', label: 'كورساتي', icon: <GraduationCap size={19} /> },
        { to: '/app/assignments', label: 'الواجبات والتصحيح', icon: <ClipboardList size={19} /> },
        { to: '/app/library', label: 'المكتبة', icon: <Library size={19} /> },
        notif,
      ];
    case 'STUDENT':
      return [
        dash,
        { to: '/app/courses', label: 'كورساتي', icon: <GraduationCap size={19} /> },
        { to: '/app/assignments', label: 'واجباتي', icon: <ClipboardList size={19} /> },
        { to: '/app/grades', label: 'درجاتي', icon: <BarChart3 size={19} /> },
        { to: '/app/library', label: 'المكتبة', icon: <Library size={19} /> },
        notif,
      ];
    case 'PARENT':
      return [
        dash,
        { to: '/app/grades', label: 'متابعة الأبناء', icon: <Users size={19} /> },
        notif,
      ];
    default:
      return [dash, notif];
  }
}

const PROFILE_COLORS: Record<string, string> = {
  PLATFORM_SUPER_ADMIN: '#4e0f27',
};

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
  const tenantName =
    user.role === 'PLATFORM_SUPER_ADMIN'
      ? institutions.find((i) => i.id === tenantId)?.nameAr || 'منصة CHILMS العامة'
      : institution?.nameAr;

  const sidebar = (
    <div className="flex h-full flex-col">
      {/* Brand */}
      <div className="flex items-center gap-3 px-5 pb-5 pt-6">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-accent to-amber-600 text-xl font-extrabold text-white shadow-md" dir="ltr">
          C
        </span>
        <div className="min-w-0">
          <p className="text-lg font-extrabold leading-5 text-white" dir="ltr">
            CHILMS
          </p>
          <p className="truncate text-[11px] text-white/60">نظام إدارة التعلم</p>
        </div>
      </div>

      <div className="mx-4 mb-4 rounded-xl bg-white/[0.07] px-3.5 py-2.5">
        <p className="truncate text-[13px] font-bold text-white">{tenantName}</p>
        <p className="mt-0.5 text-[11px] text-white/55">{ROLE_LABELS[user.role]}</p>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `relative flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                isActive
                  ? 'bg-accent text-white shadow-md shadow-black/20'
                  : 'text-white/75 hover:bg-white/[0.08] hover:text-white'
              }`
            }
          >
            {item.icon}
            {item.label}
            {item.to === '/app/notifications' && unread > 0 && (
              <span className="num ms-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[11px] font-bold text-white">
                {unread}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-white/10 px-4 py-4">
        <div className="flex items-center gap-3">
          <Avatar name={user.fullName} size={40} color={PROFILE_COLORS[user.role]} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-white">{user.fullName}</p>
            <p className="truncate text-[11px] text-white/55" dir="ltr">
              {user.email}
            </p>
          </div>
          <button
            onClick={() => {
              logout();
              navigate('/login');
            }}
            className="flex h-9 w-9 items-center justify-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-white"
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
      {/* Sidebar — desktop */}
      <aside className="fixed inset-y-0 right-0 z-40 hidden w-[272px] bg-gradient-to-b from-primary to-primary-dark lg:block">
        {sidebar}
      </aside>

      {/* Sidebar — mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button aria-label="إغلاق" className="absolute inset-0 bg-black/55" onClick={() => setMobileOpen(false)} />
          <aside className="animate-pop absolute inset-y-0 right-0 w-[280px] bg-gradient-to-b from-primary to-primary-dark shadow-pop">
            {sidebar}
          </aside>
        </div>
      )}

      <div className="lg:pe-[272px]">
        {/* Topbar */}
        <header className="sticky top-0 z-30 border-b border-primary/10 bg-surface/85 backdrop-blur-md dark:border-white/10 dark:bg-surface-dark/85">
          <div className="flex h-[64px] items-center gap-3 px-4 sm:px-6">
            <button
              className="flex h-10 w-10 items-center justify-center rounded-xl text-ink/70 hover:bg-primary/10 lg:hidden dark:text-white/70"
              onClick={() => setMobileOpen(true)}
              aria-label="القائمة"
            >
              <Menu size={20} />
            </button>

            {user.role === 'PLATFORM_SUPER_ADMIN' && (
              <label className="flex items-center gap-2 text-sm">
                <span className="hidden font-semibold text-ink/60 sm:block dark:text-white/60">
                  العمل داخل مؤسسة:
                </span>
                <select
                  value={tenantId ? String(tenantId) : ''}
                  onChange={(e) => selectTenant(e.target.value ? Number(e.target.value) : null)}
                  className="max-w-[220px] rounded-xl border border-primary/20 bg-white px-3 py-2 text-sm font-semibold text-primary outline-none focus:border-primary/50 dark:bg-white/10 dark:text-white"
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

            <div className="ms-auto flex items-center gap-1.5">
              <button
                onClick={() => setDark((d) => !d)}
                className="flex h-10 w-10 items-center justify-center rounded-xl text-ink/70 transition hover:bg-primary/10 hover:text-primary dark:text-white/70"
                aria-label="تبديل الوضع الداكن"
                title={dark ? 'الوضع النهاري' : 'الوضع الليلي'}
              >
                {dark ? <Sun size={19} /> : <Moon size={19} />}
              </button>
              <Link
                to="/app/notifications"
                className="relative flex h-10 w-10 items-center justify-center rounded-xl text-ink/70 transition hover:bg-primary/10 hover:text-primary dark:text-white/70"
                aria-label="الإشعارات"
              >
                <Bell size={19} />
                {unread > 0 && (
                  <span className="num absolute -top-0.5 -left-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[11px] font-bold text-white">
                    {unread}
                  </span>
                )}
              </Link>
              {user.role === 'STUDENT' && (
                <span className="ms-1 hidden items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary sm:inline-flex dark:bg-white/10 dark:text-accent">
                  <BookOpen size={14} />
                  طالب
                </span>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-6 sm:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
