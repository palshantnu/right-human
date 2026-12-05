'use client';

import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { useStore } from '@/components/providers/StoreProvider';
import { ApiError } from '@/lib/api';
import { loginUrl, webApi } from '@/lib/client-api';

/** "Write a review" for logged-in customers; it shows after the team approves it. */
export function WriteReview({ productId, productName }: { productId: number; productName: string }) {
  const { loggedIn, ready } = useStore();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState('');
  const [review, setReview] = useState('');
  const [city, setCity] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');

  if (!ready) return null;
  if (!loggedIn) {
    return (
      <Button href={loginUrl(pathname)} variant="outline" size="md">
        Login to write a review
      </Button>
    );
  }
  if (done) return <p className="rounded-xl bg-emerald-50 px-4 py-3 text-small text-emerald-800">{done}</p>;
  if (!open) {
    return (
      <Button variant="outline" size="md" onClick={() => setOpen(true)}>
        Write a review
      </Button>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!rating) return setError('Choose a rating.');
    setBusy(true);
    try {
      await webApi(`/products/${productId}/reviews`, { method: 'POST', body: { rating, title, review, city } });
      setDone('Thank you! Your review will show after a quick check.');
    } catch (err) {
      const e2 = err as ApiError;
      setError(Object.values(e2.errors ?? {})[0]?.[0] ?? e2.message ?? 'Could not send the review.');
    } finally {
      setBusy(false);
    }
  }

  const input = 'mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2.5 text-body focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600/20';
  return (
    <form onSubmit={submit} className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-4 md:p-5" aria-label={`Review ${productName}`}>
      <fieldset>
        <legend className="text-small font-semibold text-slate-900">Your rating</legend>
        <div className="mt-1 flex gap-1" role="radiogroup" aria-label="Rating">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={rating === n}
              aria-label={`${n} star${n > 1 ? 's' : ''}`}
              onClick={() => setRating(n)}
              className={`text-3xl leading-none ${n <= rating ? 'text-amber-500' : 'text-slate-300'} hover:text-amber-400`}
            >
              ★
            </button>
          ))}
        </div>
      </fieldset>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <label className="text-small font-medium text-slate-700">
          Title (optional)
          <input className={input} value={title} maxLength={150} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label className="text-small font-medium text-slate-700">
          Your city (optional)
          <input className={input} value={city} maxLength={120} onChange={(e) => setCity(e.target.value)} />
        </label>
      </div>
      <label className="mt-4 block text-small font-medium text-slate-700">
        Your review
        <textarea className={`${input} min-h-28`} value={review} maxLength={2000} required onChange={(e) => setReview(e.target.value)} />
      </label>
      {error ? <p className="mt-3 text-small text-red-700" role="alert">{error}</p> : null}
      <div className="mt-4 flex gap-2">
        <Button type="submit" size="md" disabled={busy}>
          {busy ? 'Sending…' : 'Send review'}
        </Button>
        <Button type="button" variant="ghost" size="md" onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
