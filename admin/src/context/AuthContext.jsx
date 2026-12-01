import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../api/auth';
import { adminApi } from '../api/admin';
import { tokenStorage } from '../utils/tokenStorage';

const AuthContext = createContext(null);

/**
 * session (GET /api/admin/session): { user: { id, name, email, type }, permissions: { order: true, ... }, site }
 * type: '1' super admin, '4' staff, '5' manager — same as the old panel.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(Boolean(tokenStorage.get()));

  // Restore the session from a stored token.
  useEffect(() => {
    if (!tokenStorage.get()) return;
    authApi
      .me()
      .then(async (data) => {
        setUser(data.user);
        setIsAdmin(Boolean(data.is_admin));
        if (data.is_admin) setSession(await adminApi.session());
      })
      .catch(() => tokenStorage.clear())
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (credentials) => {
    const data = await authApi.login(credentials);
    if (!data || !data.token) {
      throw { status: 0, message: 'Unexpected response from the server. Please try again.', errors: {} };
    }
    if (!data.is_admin) {
      // Not an admin: do not keep the token around.
      throw { status: 403, message: 'This account does not have admin access.', errors: {} };
    }
    tokenStorage.set(data.token);
    try {
      setSession(await adminApi.session());
    } catch (err) {
      tokenStorage.clear();
      throw err;
    }
    setUser(data.user);
    setIsAdmin(true);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // token may already be invalid; ignore
    }
    tokenStorage.clear();
    setUser(null);
    setIsAdmin(false);
    setSession(null);
  }, []);

  const value = useMemo(() => {
    const type = session?.user?.type ?? null;
    return {
      user,
      isAdmin,
      session,
      type,
      /** can('order') or can('possale', 'cancelorders') → any of them */
      can: (...keys) => keys.some((k) => Boolean(session?.permissions?.[k])),
      isType: (...types) => types.includes(type),
      isAuthenticated: Boolean(user),
      loading,
      login,
      logout,
    };
  }, [user, isAdmin, session, loading, login, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
