import { lazy, Suspense } from 'react';
import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import type { Role } from './api/types';
import { useMe } from './auth';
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

function RequireRole({ role }: { role: Role }) {
  const me = useMe();
  const tt = useT();
  if (me.isLoading) return <Spinner label={tt('loading')} />;
  if (!me.data) return <Navigate to="/login" replace />;
  if (me.data.role !== role) return <Navigate to={me.data.role === 'owner' ? '/owner' : '/app'} replace />;
  return <Outlet />;
}

function Landing() {
  const me = useMe();
  const tt = useT();
  if (me.isLoading) return <Spinner label={tt('loading')} />;
  if (!me.data) return <Marketing />;
  return <Navigate to={me.data.role === 'owner' ? '/owner' : '/app'} replace />;
}

export function App() {
  return (
    <ToastProvider>
      <Suspense fallback={<div className="mx-auto max-w-7xl px-4"><Spinner /></div>}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register/owner" element={<Register />} />
          <Route element={<RequireRole role="owner" />}>
            <Route element={<Shell />}>
              <Route path="/owner" element={<Dashboard />} />
              <Route path="/owner/policies" element={<Policies />} />
              <Route path="/owner/scenarios" element={<Scenarios />} />
              <Route path="/owner/employees" element={<Employees />} />
              <Route path="/owner/employees/:id" element={<Employees />} />
              <Route path="/owner/settings" element={<Settings />} />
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
