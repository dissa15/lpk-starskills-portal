import { Suspense, lazy } from 'react';
import { RouterProvider, createBrowserRouter, Navigate } from 'react-router-dom';
import PublicLayout from './layouts/PublicLayout';
import HomePage from './pages/public/HomePage';
import ProgramDetailPage from './pages/public/ProgramDetailPage';
import { hasBackendToken } from './services/adminAuthService';

const RecommendationPage = lazy(() => import('./pages/public/RecommendationPage'));

const AdminLayout = lazy(() => import('./components/admin/AdminLayout'));
const AdminLoginPage = lazy(() => import('./pages/admin/AdminLoginPage'));
const AdminForgotPasswordPage = lazy(() => import('./pages/admin/AdminForgotPasswordPage'));
const AdminResetPasswordPage = lazy(() => import('./pages/admin/AdminResetPasswordPage'));
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'));
const AdminHomePage = lazy(() => import('./pages/admin/AdminHomePage'));
const AdminProfilePage = lazy(() => import('./pages/admin/AdminProfilePage'));
const AdminProgramsPage = lazy(() => import('./pages/admin/AdminProgramsPage'));
const AdminNewsListPage = lazy(() => import('./pages/admin/AdminNewsListPage'));
const AdminNewsFormPage = lazy(() => import('./pages/admin/AdminNewsFormPage'));
const AdminArticlesPage = lazy(() => import('./pages/admin/AdminArticlesPage'));
const AdminTestimonialsPage = lazy(() => import('./pages/admin/AdminTestimonialsPage'));
const AdminQuizPage = lazy(() => import('./pages/admin/AdminQuizPage'));
const AdminPartnersPage = lazy(() => import('./pages/admin/AdminPartnersPage'));
const AdminContactPage = lazy(() => import('./pages/admin/AdminContactPage'));

function AdminSuspenseFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-cream text-sm font-medium text-ink-muted">
      Memuat halaman...
    </div>
  );
}

function withSuspense(element) {
  return <Suspense fallback={<AdminSuspenseFallback />}>{element}</Suspense>;
}

// Panel admin hanya bisa dibuka setelah login ke backend (tidak ada lagi Mode Demo Lokal)
function RequireAdmin({ children }) {
  return hasBackendToken() ? children : <Navigate to="/admin/login" replace />;
}

const router = createBrowserRouter([
  {
    element: <PublicLayout />,
    children: [
      { path: '/', element: <HomePage /> },
      // Halaman daftar program sudah dihapus: link lama diarahkan ke section Program Unggulan
      { path: '/programs', element: <Navigate to={{ pathname: '/', hash: '#program-unggulan' }} replace /> },
      { path: '/programs/:slug', element: <ProgramDetailPage /> },
      { path: '/rekomendasi', element: withSuspense(<RecommendationPage />) },
      { path: '/rekomendasi-jurusan', element: withSuspense(<RecommendationPage />) },
    ],
  },
  {
    path: '/admin/login',
    element: withSuspense(<AdminLoginPage />),
  },
  { path: '/admin/lupa-password', element: withSuspense(<AdminForgotPasswordPage />) },
  { path: '/admin/reset-password', element: withSuspense(<AdminResetPasswordPage />) },
  {
    path: '/admin',
    element: <RequireAdmin>{withSuspense(<AdminLayout />)}</RequireAdmin>,
    children: [
      { index: true, element: withSuspense(<AdminDashboardPage />) },
      { path: 'beranda', element: withSuspense(<AdminHomePage />) },
      { path: 'profil', element: withSuspense(<AdminProfilePage />) },
      { path: 'program', element: withSuspense(<AdminProgramsPage />) },
      { path: 'berita', element: withSuspense(<AdminNewsListPage />) },
      { path: 'berita/tambah', element: withSuspense(<AdminNewsFormPage key="new" />) },
      { path: 'berita/:id/edit', element: withSuspense(<AdminNewsFormPage key="edit" />) },
      { path: 'artikel', element: withSuspense(<AdminArticlesPage />) },
      { path: 'testimoni', element: withSuspense(<AdminTestimonialsPage />) },
      { path: 'rekomendasi', element: withSuspense(<AdminQuizPage />) },
      { path: 'mitra', element: withSuspense(<AdminPartnersPage />) },
      { path: 'kontak', element: withSuspense(<AdminContactPage />) },
    ],
  },
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
