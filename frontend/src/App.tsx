import { lazy, Suspense } from 'react';
import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import type { Role } from './api/types';
import { useSession } from './auth';
import { Shell } from './components/Shell';
import { Spinner, ToastProvider } from './components/ui';
import { useT } from './prefs';
import Login from './pages/Login';
import { Marketing } from './pages/Marketing';
import Register from './pages/Register';

const Dashboard = lazy(() => import('./pages/owner/Dashboard'));
const Policies = lazy(() => import('./pages/owner/Policies'));
const Scenarios = lazy(() => import('./pages/owner/Scenarios'));
const Employees = lazy(() => import('./pages/owner/Employees'));
const EmployeeHome = lazy(() => import('./pages/employee/Home'));
const Training = lazy(() => import('./pages/employee/Training'));
const Result = lazy(() => import('./pages/employee/Result'));
const EnglishPractice = lazy(() => import('./pages/employee/EnglishPractice'));
const Rulebook = lazy(() => import('./pages/employee/Rulebook'));
const Settings = lazy(() => import('./pages/owner/Settings'));
const StaffPreview = lazy(() => import('./pages/owner/Preview'));

function homeFor(role: Role) {
  return role === 'owner' ? '/owner' : '/app';
}

function RequireRole({ role }: { role: Role }) {
  const session = useSession();
  const tt = useT();
  if (session.status === 'loading') return <Spinner label={tt('loading')} />;
  if (session.status === 'unauthenticated') return <Navigate to="/login" replace />;
  if (session.user.role !== role) return <Navigate to={homeFor(session.user.role)} replace />;
  return <Outlet />;
}

function Landing() {
  const session = useSession();
  const tt = useT();
  if (session.status === 'loading') return <Spinner label={tt('loading')} />;
  if (session.status === 'unauthenticated') return <Marketing />;
  return <Navigate to={homeFor(session.user.role)} replace />;
}

export function App() {
  return (
    <ToastProvider>
      <Suspense fallback={<div className="mx-auto max-w-7xl px-4"><Spinner /></div>}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/register/owner" element={<Register />} />
          <Route element={<RequireRole role="owner" />}>
            <Route element={<Shell />}>
              <Route path="/owner" element={<Dashboard />} />
              <Route path="/owner/policies" element={<Policies />} />
              <Route path="/owner/scenarios" element={<Scenarios />} />
              <Route path="/owner/employees" element={<Employees />} />
              <Route path="/owner/employees/:id" element={<Employees />} />
              <Route path="/owner/settings" element={<Settings />} />
              <Route path="/owner/preview" element={<StaffPreview />} />
            </Route>
          </Route>
          <Route element={<RequireRole role="employee" />}>
            <Route element={<Shell />}>
              <Route path="/app" element={<EmployeeHome />} />
              <Route path="/app/rules" element={<Rulebook />} />
              <Route path="/app/english" element={<EnglishPractice />} />
              <Route path="/app/result/:id" element={<Result />} />
            </Route>
            {/* Chat is full-screen, like a messaging app */}
            <Route path="/app/session/:id" element={<Training />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </ToastProvider>
  );
}
