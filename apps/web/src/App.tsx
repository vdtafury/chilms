import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth/AuthContext';
import { LoadingCenter } from './components/ui';
import AppShell from './layouts/AppShell';
import AssignmentsPage from './pages/Assignments';
import CoursesPage from './pages/Courses';
import DashboardPage from './pages/Dashboard';
import GradesPage from './pages/Grades';
import HomePage from './pages/Home';
import InstitutionsPage from './pages/Institutions';
import LibraryPage from './pages/Library';
import LoginPage from './pages/Login';
import NotificationsPage from './pages/Notifications';
import ReaderPage from './pages/Reader';
import ReportsPage from './pages/Reports';
import SettingsPage from './pages/Settings';
import StructurePage from './pages/Structure';
import UsersPage from './pages/Users';
import type { Role } from './types';

function Protected({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingCenter text="جارٍ التحقق من جلستك…" />;
  if (!user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function RequireRole({ roles, children }: { roles: Role[]; children: React.ReactNode }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (!roles.includes(user.role)) return <Navigate to="/app/dashboard" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />

      <Route
        path="/app"
        element={
          <Protected>
            <AppShell />
          </Protected>
        }
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route
          path="institutions"
          element={
            <RequireRole roles={['PLATFORM_SUPER_ADMIN']}>
              <InstitutionsPage />
            </RequireRole>
          }
        />
        <Route
          path="structure"
          element={
            <RequireRole roles={['PLATFORM_SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ACADEMIC_MANAGER']}>
              <StructurePage />
            </RequireRole>
          }
        />
        <Route
          path="users"
          element={
            <RequireRole roles={['PLATFORM_SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ACADEMIC_MANAGER', 'TEACHER', 'TEACHING_ASSISTANT']}>
              <UsersPage />
            </RequireRole>
          }
        />
        <Route path="courses" element={<CoursesPage />} />
        <Route
          path="assignments"
          element={
            <RequireRole roles={['PLATFORM_SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ACADEMIC_MANAGER', 'TEACHER', 'TEACHING_ASSISTANT', 'STUDENT']}>
              <AssignmentsPage />
            </RequireRole>
          }
        />
        <Route
          path="grades"
          element={
            <RequireRole roles={['STUDENT', 'PARENT']}>
              <GradesPage />
            </RequireRole>
          }
        />
        <Route path="library" element={<LibraryPage />} />
        <Route path="library/:bookId/read" element={<ReaderPage />} />
        <Route
          path="reports"
          element={
            <RequireRole roles={['PLATFORM_SUPER_ADMIN', 'INSTITUTION_ADMIN', 'ACADEMIC_MANAGER']}>
              <ReportsPage />
            </RequireRole>
          }
        />
        <Route
          path="settings"
          element={
            <RequireRole roles={['INSTITUTION_ADMIN', 'ACADEMIC_MANAGER', 'PLATFORM_SUPER_ADMIN']}>
              <SettingsPage />
            </RequireRole>
          }
        />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="*" element={<Navigate to="dashboard" replace />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
