import {
  BarChart3,
  Bell,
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

interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
}

function navForRole(role: string): NavItem[] {
  const dash = { to: '/app/dashboard', label: 'الرئيسية', icon: <LayoutDashboard size={16} /> };
  const structure = { to: '/app/structure', label: 'الهيكل', icon: <Network size={16} /> };
  const users = { to: '/app/users', label: 'المستخدمون', icon: <Users size={16} /> };
  const courses = { to: '/app/courses', label: 'الكورسات', icon: <GraduationCap size={16} /> };
  const assignments = { to: '/app/assignments', label: 'الواجبات', icon: <ClipboardList size={16} /> };
  const library = { to: '/app/library', label: 'المكتبة', icon: <Library size={16} /> };
  const reports = { to: '/app/reports', label: 'التقارير', icon: <BarChart3 size={16} /> };
  const settings = { to: '/app/settings', label: 'الإعدادات', icon: <Settings size={16} /> };

  switch (role) {
    case 'INSTITUTION_ADMIN':
      return [dash, library, courses, assignments, users, structure, reports, settings];
    case 'ACADEMIC_MANAGER':
      return [dash, library, courses, assignments, users, structure, reports];
    case 'TEACHER':
    case 'TEACHING_ASSISTANT':
      return [
        dash,
        { ...courses, label: 'كورساتي' },
        assignments,
        library,
      ];
    case 'STUDENT':
      return [
        dash,
        library,
        { ...courses, label: 'كورساتي' },
        { ...assignments, label: 'واجباتي' },
        { to: '/app/grades', label: 'درجاتي', icon: <BarChart3 size={16} /> },
      ];
    case 'PARENT':
      return [dash, { to: '/app/grades', label: 'متابعة الأبناء', icon: <Users size={16} /> }];
    default:
      return [dash];
  }
}

export default function AppShell() {
  const { user, institute, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dark, setDark] = useState(() => localStorage.getItem('chilms_dark') === '1');
  const [unread, setUnread] = useState(0);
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

  if (!user) return null;
  const items = navForRole(user.role);

  const instWords = (institute?.nameAr || 'معهد القاهرة العالي').split(' ');
  const brandTitle = instWords.slice(0, 3).join(' ');

  return (
    <div className="min-h-screen">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:right-4 focus:top-4 focus:z-[70] focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-white"
      >
        تخطَّ إلى المحتوى الرئيسي
      </a>

      {/* Floating Apple Liquid Glass Top Navbar (No Sidebar) */}
      <div className="sticky top-0 z-40 px-3 pt-3 sm:px-6 sm:pt-4">
        <header className="glass-nav mx-auto max-w-[1260px] rounded-2xl px-3 py-2 sm:px-4">
          <div className="flex items-center justify-between gap-3">
            {/* Brand */}
            <Link
              to="/app/dashboard"
              className="flex shrink-0 items-center gap-2.5 rounded-xl px-1.5 py-1 transition-opacity hover:opacity-90"
            >
              <img
                src="/logo.png"
                alt=""
                className="h-9 w-9 shrink-0 rounded-xl object-contain"
                aria-hidden
              />
              <div className="hidden min-w-0 sm:block">
                <p className="truncate text-[14px] font-bold leading-4 text-ink dark:text-white">
                  {brandTitle}
                </p>
                <p className="truncate text-[11px] leading-4 text-ink/55 dark:text-white/55">
                  {ROLE_LABELS[user.role]}
                </p>
              </div>
            </Link>

            {/* Center Glass Segmented Tabs (Desktop) */}
            <nav
              aria-label="التنقل الرئيسي"
              className="glass-dock no-scrollbar hidden max-w-[680px] items-center gap-1 overflow-x-auto rounded-full p-1 lg:flex"
            >
              {items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-all duration-200 ${
                      isActive
                        ? 'glass-tab-active'
                        : 'text-ink/75 hover:bg-white/60 hover:text-ink dark:text-white/75 dark:hover:bg-white/10 dark:hover:text-white'
                    }`
                  }
                >
                  {item.icon}
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </nav>

            {/* Right Controls (Theme, Notifications, User Pill, Mobile Menu) */}
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                onClick={() => setDark((d) => !d)}
                className="flex h-9 w-9 items-center justify-center rounded-full text-ink/75 transition-all hover:bg-white/70 hover:text-primary dark:text-white/75 dark:hover:bg-white/10 dark:hover:text-accent"
                aria-label={dark ? 'التبديل إلى الوضع النهاري' : 'التبديل إلى الوضع الليلي'}
                title={dark ? 'الوضع النهاري' : 'الوضع الليلي'}
              >
                {dark ? <Sun size={18} /> : <Moon size={18} />}
              </button>

              <NavLink
                to="/app/notifications"
                className={({ isActive }) =>
                  `relative flex h-9 w-9 items-center justify-center rounded-full transition-all ${
                    isActive
                      ? 'bg-primary text-white shadow-sm'
                      : 'text-ink/75 hover:bg-white/70 hover:text-primary dark:text-white/75 dark:hover:bg-white/10 dark:hover:text-accent'
                  }`
                }
                aria-label={unread ? `الإشعارات، ${unread} غير مقروء` : 'الإشعارات'}
                title="الإشعارات"
              >
                <Bell size={18} />
                {unread > 0 && (
                  <span className="num absolute -top-0.5 -left-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white shadow-sm">
                    {unread}
                  </span>
                )}
              </NavLink>

              {/* User Glass Pill */}
              <div className="glass-dock hidden items-center gap-2 rounded-full py-1 pe-1.5 ps-2.5 sm:flex">
                <Avatar name={user.fullName} size={28} />
                <span className="max-w-[110px] truncate text-xs font-bold text-ink dark:text-white">
                  {user.fullName}
                </span>
                <button
                  onClick={() => {
                    logout();
                    navigate('/login');
                  }}
                  className="flex h-7 w-7 items-center justify-center rounded-full text-ink/60 transition-colors hover:bg-red-500/15 hover:text-red-600 dark:text-white/60 dark:hover:text-red-400"
                  title="تسجيل الخروج"
                  aria-label="تسجيل الخروج"
                >
                  <LogOut size={14} />
                </button>
              </div>

              {/* Mobile Menu Button */}
              <button
                onClick={() => setMobileOpen((o) => !o)}
                className="flex h-9 w-9 items-center justify-center rounded-full text-ink/80 transition-colors hover:bg-white/70 lg:hidden dark:text-white/80 dark:hover:bg-white/10"
                aria-label={mobileOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
              >
                {mobileOpen ? <X size={19} /> : <Menu size={19} />}
              </button>
            </div>
          </div>

          {/* Mobile / Tablet Glass Dropdown Tabs */}
          {mobileOpen && (
            <div className="animate-pop mt-3 border-t border-ink/10 pt-3 lg:hidden dark:border-white/10">
              <nav aria-label="التنقل على الجوال" className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {items.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold transition-all ${
                        isActive
                          ? 'glass-tab-active'
                          : 'bg-white/40 text-ink/80 hover:bg-white/75 dark:bg-white/5 dark:text-white/80 dark:hover:bg-white/12'
                      }`
                    }
                  >
                    {item.icon}
                    <span className="truncate">{item.label}</span>
                  </NavLink>
                ))}
              </nav>

              <div className="mt-3 flex items-center justify-between border-t border-ink/10 pt-3 sm:hidden dark:border-white/10">
                <div className="flex items-center gap-2.5">
                  <Avatar name={user.fullName} size={32} />
                  <div>
                    <p className="text-xs font-bold text-ink dark:text-white">{user.fullName}</p>
                    <p className="text-[11px] text-ink/55 dark:text-white/55">{ROLE_LABELS[user.role]}</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    logout();
                    navigate('/login');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-red-500/12 px-3 py-1.5 text-xs font-bold text-red-700 dark:text-red-400"
                >
                  <LogOut size={14} />
                  <span>خروج</span>
                </button>
              </div>
            </div>
          )}
        </header>
      </div>

      {/* Main Content */}
      <main
        id="main-content"
        tabIndex={-1}
        className="animate-fade-up mx-auto w-full max-w-[1260px] px-4 py-6 outline-none sm:px-6 sm:py-8"
      >
        <Outlet />
      </main>
    </div>
  );
}
