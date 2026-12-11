'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { useStore } from '@/components/providers/StoreProvider';
import { brand } from '@/data/site';
import { recordVisit, referralStore } from '@/lib/referral-client';

/** Saves the partner code, then lets the visitor shop or get the app. The code is used at their first login. */
export function RefLanding({ code, partner }: { code: string; partner: string | null }) {
  const { loggedIn, ready } = useStore();
  useEffect(() => {
    if (!partner) return;
    // counts the click on the server and remembers this visitor for the admin's attribution window
    recordVisit(code)
      .then((r) => referralStore.set(code, r.attribution_days))
      .catch(() => referralStore.set(code));
  }, [code, partner]);

  // Play Store passes "referrer" to the app on first install
  const playUrl = `${brand.playStoreUrl}&referrer=${encodeURIComponent(`ref_code=${code}`)}`;
  if (!partner) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-card">
        <h1 className="text-h2 font-bold">This link is not active</h1>
        <p className="mt-2 text-slate-600">You can still explore Right Human machines and start your business.</p>
        <Button href="/" className="mt-6">
          Explore Right Human
        </Button>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-lg rounded-3xl border border-primary-200 bg-white p-8 text-center shadow-card">
      <p className="text-small font-semibold uppercase tracking-wide text-primary-700">Invitation</p>
      <h1 className="mt-2 text-h2 font-bold">{partner} invited you to Right Human</h1>
      <p className="mt-3 text-slate-600">Machines, raw material and training to start your own business — with delivery across India and support on WhatsApp.</p>
      {ready && loggedIn ? (
        <p className="mt-4 rounded-xl bg-surface px-4 py-3 text-small text-slate-600">You are already logged in, so this invite applies only to new accounts.</p>
      ) : null}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <Button href={ready && loggedIn ? '/' : '/user/login?redirect=/'} size="lg">
          {ready && loggedIn ? 'Start shopping' : 'Join & start shopping'}
        </Button>
        <Button href={playUrl} external variant="outline" size="lg">
          Get the app
        </Button>
      </div>
    </div>
  );
}
