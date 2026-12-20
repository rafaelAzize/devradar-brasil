import { lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { RequireAuth } from '@/components/layout/RequireAuth';
import { HomePage } from '@/pages/HomePage';
import { JobsPage } from '@/pages/JobsPage';
import { NotFoundPage } from '@/pages/NotFoundPage';

const RELOAD_FLAG = 'devradar-chunk-reload';

/**
 * Após um novo deploy (ou reinício do servidor de desenvolvimento) os arquivos antigos
 * das rotas deixam de existir. Recarregamos a página uma única vez para buscar a versão nova;
 * se falhar de novo, o ErrorBoundary exibe a tela de recuperação.
 */
async function loadWithRetry<T>(loader: () => Promise<T>): Promise<T> {
  try {
    const mod = await loader();
    sessionStorage.removeItem(RELOAD_FLAG);
    return mod;
  } catch (error) {
    if (!sessionStorage.getItem(RELOAD_FLAG)) {
      sessionStorage.setItem(RELOAD_FLAG, '1');
      window.location.reload();
      return new Promise<T>(() => undefined); // aguarda o reload
    }
    throw error;
  }
}

// Code-splitting das rotas secundárias
const named = <T extends Record<string, React.ComponentType>>(loader: () => Promise<T>, key: keyof T) =>
  lazy(() => loadWithRetry(loader).then((m) => ({ default: m[key] as React.ComponentType })));

const JobDetailPage = named(() => import('@/pages/JobDetailPage'), 'JobDetailPage');
const StatsPage = named(() => import('@/pages/StatsPage'), 'StatsPage');
const LoginPage = named(() => import('@/pages/AuthPages'), 'LoginPage');
const RegisterPage = named(() => import('@/pages/AuthPages'), 'RegisterPage');
const SubmitJobPage = named(() => import('@/pages/SubmitJobPage'), 'SubmitJobPage');
const AboutPage = named(() => import('@/pages/AboutPage'), 'AboutPage');
const DashboardLayout = named(() => import('@/pages/dashboard/DashboardLayout'), 'DashboardLayout');
const FavoritesTab = named(() => import('@/pages/dashboard/FavoritesTab'), 'FavoritesTab');
const ApplicationsTab = named(() => import('@/pages/dashboard/ApplicationsTab'), 'ApplicationsTab');
const AlertsTab = named(() => import('@/pages/dashboard/AlertsTab'), 'AlertsTab');
const NotificationsTab = named(() => import('@/pages/dashboard/NotificationsTab'), 'NotificationsTab');
const SubmissionsTab = named(() => import('@/pages/dashboard/SubmissionsTab'), 'SubmissionsTab');
const AdminPage = named(() => import('@/pages/admin/AdminPage'), 'AdminPage');

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="vagas" element={<JobsPage />} />
        <Route path="vagas/:slug" element={<JobDetailPage />} />
        <Route path="estatisticas" element={<StatsPage />} />
        <Route path="entrar" element={<LoginPage />} />
        <Route path="cadastro" element={<RegisterPage />} />
        <Route path="enviar-vaga" element={<SubmitJobPage />} />
        <Route path="sobre" element={<AboutPage />} />
        <Route
          path="painel"
          element={
            <RequireAuth>
              <DashboardLayout />
            </RequireAuth>
          }
        >
          <Route index element={<FavoritesTab />} />
          <Route path="candidaturas" element={<ApplicationsTab />} />
          <Route path="alertas" element={<AlertsTab />} />
          <Route path="notificacoes" element={<NotificationsTab />} />
          <Route path="indicacoes" element={<SubmissionsTab />} />
        </Route>
        <Route
          path="admin"
          element={
            <RequireAuth roles={['ADMIN', 'MODERATOR']}>
              <AdminPage />
            </RequireAuth>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
