'use client';

import { apiFetch } from './api';

/**
 * Referral tracking in the browser:
 *  - a random Visitor ID (no personal data) so the server can remember partner-link visits before login
 *  - the partner code the visitor came with, kept for the admin's attribution window (default 30 days)
 * First-touch: a later partner link does not replace a code that is still valid (the server decides finally).
 */
const KEY = 'rh_ref';
const VID_KEY = 'rh_vid';
const DEFAULT_DAYS = 30;

type Saved = { code: string; at: number; days?: number };

function read(): Saved | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Saved | null;
    if (!v?.code) return null;
    if (Date.now() - v.at > (v.days ?? DEFAULT_DAYS) * 86_400_000) return null;
    return v;
  } catch {
    return null;
  }
}

/** Random id for this browser (kept in localStorage and a 1-year cookie). */
export function visitorId(): string | null {
  try {
    let id = localStorage.getItem(VID_KEY);
    if (!id) {
      const m = document.cookie.match(/(?:^|; )rh_vid=([A-Za-z0-9_-]{8,64})/);
      id = m?.[1] ?? (crypto.randomUUID?.() ?? `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`).replace(/-/g, '');
      localStorage.setItem(VID_KEY, id);
    }
    document.cookie = `rh_vid=${id}; path=/; max-age=31536000; samesite=lax`;
    return id;
  } catch {
    return null;
  }
}

export const referralStore = {
  /** Saves the code unless another valid one is already saved (first-touch). */
  set(code: string, days = DEFAULT_DAYS) {
    try {
      const cur = read();
      if (cur && cur.code !== code.toUpperCase()) return;
      localStorage.setItem(KEY, JSON.stringify({ code: code.toUpperCase(), at: cur?.at ?? Date.now(), days }));
    } catch {
      /* storage blocked */
    }
  },
  get(): string | null {
    return read()?.code ?? null;
  },
  clear() {
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
  },
};

/** Tells the server this visitor opened a partner link (or typed a partner code). Throws when the code is not valid. */
const inFlight = new Map<string, Promise<{ partner_name: string; attribution_days: number }>>();
export function recordVisit(code: string, source: 'web' | 'manual' = 'web'): Promise<{ partner_name: string; attribution_days: number }> {
  // one click per page load (React may run the effect twice)
  const key = `${source}:${code.toUpperCase()}`;
  const known = inFlight.get(key);
  if (known) return known;
  const p = sendVisit(code, source);
  inFlight.set(key, p);
  p.catch(() => inFlight.delete(key));
  return p;
}
async function sendVisit(code: string, source: 'web' | 'manual'): Promise<{ partner_name: string; attribution_days: number }> {
  const res = await apiFetch<{ data: { partner_name: string; attribution_days: number } }>('/api/web/referral/visit', {
    method: 'POST',
    body: { code: code.toUpperCase(), visitor_id: visitorId(), source },
  });
  return res.data;
}
