'use client';

import { usePathname } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { Logo } from '@/components/brand/Logo';
import { useStore } from '@/components/providers/StoreProvider';
import { LoginOtp } from './LoginOtp';

/** Visitors can explore for this long before they must log in. */
const FREE_MS = 60_000;
const START_KEY = 'rh_visit_start';

/**
 * Pages that stay open without login: the login page itself, the partner form, the account
 * deletion request and the policy pages (Google Play and payment providers need them public).
 */
const OPEN = [/^\/user\/login/, /^\/partner\//, /^\/userdeleteview/, /^\/(privacypolicy|termsconditionss|refundpolicy|shippingpolicy|cancellationpolicy)/];
// Search engines and link previews read pages without logging in (an overlay would hurt SEO).
const BOT = /bot|crawl|spider|slurp|facebookexternalhit|whatsapp|telegram|preview|lighthouse|headless/i;

function startedAt(): number {
  try {
    const v = Number(localStorage.getItem(START_KEY));
    if (v > 0 && v <= Date.now()) return v;
    const now = Date.now();
    localStorage.setItem(START_KEY, String(now));
    return now;
  } catch {
    return Date.now();
  }
}

/**
 * After one minute on the site a logged-out visitor sees a login window that cannot be closed.
 * The minute counts across pages and reloads (stored in localStorage), so a refresh does not reset it.
 */
export function LoginGate() {
  const { ready, loggedIn } = useStore();
  const pathname = usePathname();
  const [due, setDue] = useState(false);

  const exempt = OPEN.some((r) => r.test(pathname ?? '/'));

  useEffect(() => {
    if (!ready || loggedIn) return setDue(false);
    if (typeof navigator !== 'undefined' && BOT.test(navigator.userAgent)) return;
    const wait = startedAt() + FREE_MS - Date.now();
    if (wait <= 0) return setDue(true);
    const t = setTimeout(() => setDue(true), wait);
    return () => clearTimeout(t);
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
      <div className="w-full max-w-md rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl sm:p-8">
        <Logo className="h-10 w-auto" />
        <h2 id="gate-title" className="mt-5 text-h3 font-bold text-slate-900">
          Login to continue
        </h2>
        <p className="mt-1 mb-6 text-small text-slate-600">Enter your mobile number to keep exploring Right Human products, prices and offers. New here? Your account is created automatically.</p>
        <Suspense fallback={null}>
          <LoginOtp onSuccess={() => setDue(false)} />
        </Suspense>
      </div>
    </div>
  );
}
