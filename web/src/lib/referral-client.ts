'use client';

/** The partner code a visitor arrived with (/r/{code}); sent once with the OTP login, kept for 30 days. */
const KEY = 'rh_ref';
const DAYS = 30;

export const referralStore = {
  set(code: string) {
    try {
      localStorage.setItem(KEY, JSON.stringify({ code: code.toUpperCase(), at: Date.now() }));
    } catch {
      /* storage blocked */
    }
  },
  get(): string | null {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { code: string; at: number } | null;
      if (!v || Date.now() - v.at > DAYS * 86_400_000) return null;
      return v.code;
    } catch {
      return null;
    }
  },
  clear() {
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
  },
};
