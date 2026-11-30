import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { Loader } from '../components/ui/Loader';

/** Requires a logged-in ADMIN; otherwise redirects to /login?next=... */
export function ProtectedRoute() {
  const { isAuthenticated, isAdmin, loading } = useAuth();
  const location = useLocation();

  if (loading) return <Loader fullScreen />;
  if (!isAuthenticated || !isAdmin) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }
  return <Outlet />;
}

/** Login page only for guests. */
export function GuestRoute() {
  const { isAuthenticated, isAdmin, loading } = useAuth();
  if (loading) return <Loader fullScreen />;
  if (isAuthenticated && isAdmin) return <Navigate to="/" replace />;
  return <Outlet />;
}
