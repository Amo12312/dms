import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute from './components/common/ProtectedRoute';

// Public Upload Page (Direct Upload without ID / Password)
import PublicUploadPage   from './pages/public/PublicUploadPage';

// Auth pages
import LoginPage          from './pages/auth/LoginPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import ResetPasswordPage  from './pages/auth/ResetPasswordPage';

// Role dashboards (each contains nested routes via React Router)
import UserDashboard       from './pages/user/UserDashboard';
import AdminDashboard      from './pages/admin/AdminDashboard';
import SuperAdminDashboard from './pages/superadmin/SuperAdminDashboard';

// Smart root redirect
const RootRedirect = () => {
  const { isAuthenticated, user, loading } = useAuth();
  if (loading) return null;
  // If not authenticated, take visitors directly to Public Upload
  if (!isAuthenticated) return <Navigate to="/upload" replace />;
  const map = { user: '/user/dashboard', admin: '/admin/dashboard', superadmin: '/superadmin/dashboard' };
  return <Navigate to={map[user?.role] || '/upload'} replace />;
};

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* ── Root ── */}
          <Route path="/" element={<RootRedirect />} />

          {/* ── Public Direct Upload Portal (No Login Required) ── */}
          <Route path="/upload"        element={<PublicUploadPage />} />
          <Route path="/public-upload" element={<PublicUploadPage />} />

          {/* ── Public Auth Routes ── */}
          <Route path="/login"           element={<LoginPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password"  element={<ResetPasswordPage />} />

          {/* ── User Routes (wildcard so nested routes work) ── */}
          <Route
            path="/user/*"
            element={
              <ProtectedRoute allowedRoles={['user']}>
                <UserDashboard />
              </ProtectedRoute>
            }
          />

          {/* ── Admin Routes ── */}
          <Route
            path="/admin/*"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />

          {/* ── Super Admin Routes ── */}
          <Route
            path="/superadmin/*"
            element={
              <ProtectedRoute allowedRoles={['superadmin']}>
                <SuperAdminDashboard />
              </ProtectedRoute>
            }
          />

          {/* ── Catch-all ── */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
