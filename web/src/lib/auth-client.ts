'use client';

/** Browser-side token storage for the website login (JWT from POST /api/login). */
const TOKEN_KEY = 'rh_token';

export const authStorage = {
  get: (): string | null => (typeof window === 'undefined' ? null : window.localStorage.getItem(TOKEN_KEY)),
  set: (token: string) => window.localStorage.setItem(TOKEN_KEY, token),
  clear: () => window.localStorage.removeItem(TOKEN_KEY),
};
