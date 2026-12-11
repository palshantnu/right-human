'use client';

import { usePathname } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { LoginShowcase } from './LoginShowcase';
import { useStore } from '@/components/providers/StoreProvider';
import { LoginOtp } from './LoginOtp';

/** Visitors can explore for this long before they must log in. */
const FREE_MS = 60_000;
/**
 * Pages that stay open without login: the login page itself, the partner form, the account
 * deletion request and the policy pages (Google Play and payment providers need them public).
 */
const OPEN = [/^\/user\/login/, /^\/partner\//, /^\/userdeleteview/, /^\/(privacypolicy|termsconditionss|refundpolicy|shippingpolicy|cancellationpolicy)/];
// Search engines and link previews read pages without logging in (an overlay would hurt SEO).
const BOT = /bot|crawl|spider|slurp|facebookexternalhit|whatsapp|telegram|preview|lighthouse|headless/i;

const VISIT_KEY = 'rh_visit';
/** A visit ends when the site has not been open for this long; the next visit gets a fresh minute. */
const NEW_VISIT_GAP = 30 * 60_000;

type Visit = { start: number; seen: number };
function readVisit(): Visit | null {
  try {
    const v = JSON.parse(localStorage.getItem(VISIT_KEY) ?? 'null') as Visit | null;
    return v && v.start > 0 && v.seen > 0 ? v : null;
  } catch {
    return null;
  }
}
/** Start of the current visit (refreshing or moving between pages does not reset it). */
function visitStart(): number {
  const now = Date.now();
  const v = readVisit();
  const start = v && now - v.seen < NEW_VISIT_GAP && v.start <= now ? v.start : now;
  try {
    localStorage.setItem(VISIT_KEY, JSON.stringify({ start, seen: now }));
  } catch {
    /* private mode: the minute counts for this page only */
  }
  return start;
}
/** Marks the site as still open (keeps the visit alive). */
function touchVisit() {
  const v = readVisit();
  if (v) localStorage.setItem(VISIT_KEY, JSON.stringify({ ...v, seen: Date.now() }));
}

/**
 * After one minute on the site a logged-out visitor sees a login window that cannot be closed.
 * The minute counts per visit, across pages and reloads (a refresh does not reset it); a visit ends
 * after the site has been closed for 30 minutes.
 */
export function LoginGate() {
  const { ready, loggedIn } = useStore();
  const pathname = usePathname();
  const [due, setDue] = useState(false);

  const exempt = OPEN.some((r) => r.test(pathname ?? '/'));

  useEffect(() => {
    if (!ready || loggedIn) return setDue(false);
    if (typeof navigator !== 'undefined' && BOT.test(navigator.userAgent)) return;
    const wait = visitStart() + FREE_MS - Date.now();
    const alive = setInterval(touchVisit, 15_000);
    if (wait <= 0) {
      setDue(true);
      return () => clearInterval(alive);
    }
    const t = setTimeout(() => setDue(true), wait);
    return () => {
      clearTimeout(t);
      clearInterval(alive);
    };
  }, [ready, loggedIn]);

  const open = due && !loggedIn && !exempt;

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const block = (e: KeyboardEvent) => {
      if (e.key === 'Escape') e.preventDefault();
    };
    window.addEventListener('keydown', block, true);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', block, true);
    };
  }, [open]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-slate-900/70 p-0 backdrop-blur-sm sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="gate-title">
      <div className="max-h-[100dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl">
        <LoginShowcase compact className="px-6 pt-6 pb-12" />
        <div className="relative -mt-6 rounded-t-3xl bg-white px-6 pt-6 pb-8">
          <h2 id="gate-title" className="text-h3 font-bold text-ink">
            Login to continue
          </h2>
          <p className="mt-1 mb-5 text-small text-slate-600">Enter your mobile number. New here? Your account is created automatically.</p>
          <Suspense fallback={null}>
            <LoginOtp onSuccess={() => setDue(false)} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
