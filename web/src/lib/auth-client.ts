'use client';

/** Browser token storage for the website login (JWT from /api/web/auth/verify-otp). */
const TOKEN_KEY = 'rh_token';
const USER_KEY = 'rh_user';
const STAFF_COOKIE = 'rh_staff';

export type SessionUser = { id: number; name: string | null; email: string | null; phone: string | null };

export const authStorage = {
  get: (): string | null => (typeof window === 'undefined' ? null : window.localStorage.getItem(TOKEN_KEY)),
  getUser: (): SessionUser | null => {
    if (typeof window === 'undefined') return null;
    try {
      return JSON.parse(window.localStorage.getItem(USER_KEY) ?? 'null');
    } catch {
      return null;
    }
  },
  set: (token: string, user: SessionUser) => {
    window.localStorage.setItem(TOKEN_KEY, token);
    window.localStorage.setItem(USER_KEY, JSON.stringify(user));
  },
  setUser: (user: SessionUser) => window.localStorage.setItem(USER_KEY, JSON.stringify(user)),
  clear: () => {
    window.localStorage.removeItem(TOKEN_KEY);
    window.localStorage.removeItem(USER_KEY);
  },
};

/** Staff referral from /product/show/{id}/{staff} links (credited on buy-now orders) */
export const staffRef = {
  set: (staffId: string) => {
    if (/^\d{1,11}$/.test(staffId)) document.cookie = `${STAFF_COOKIE}=${staffId}; path=/; max-age=${60 * 60 * 24}; samesite=lax`;
  },
  get: (): string | null => {
    if (typeof document === 'undefined') return null;
    const m = document.cookie.match(new RegExp(`(?:^|; )${STAFF_COOKIE}=(\\d+)`));
    return m ? m[1] : null;
  },
};
