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

/** Section guard: same rule as the sidebar item (any of `perm`, and users.type in `types`). */
export function RequirePermission({ perm, types }) {
  const { can, isType } = useAuth();
  const allowed = (!perm || can(...perm)) && (!types || isType(...types));
  if (!allowed) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
        <p className="text-base font-medium text-slate-800">You do not have access to this section.</p>
        <p className="mt-2 text-sm text-slate-500">Ask the super admin to turn it on in Role Permission.</p>
      </div>
    );
  }
  return <Outlet />;
}
