import type { ReviewSummary } from '@/types/reviews';
import { WriteReview } from './WriteReview';

function Stars({ value, size = 'text-base' }: { value: number; size?: string }) {
  const full = Math.round(value);
  return (
    <span className={`${size} tracking-tight`} aria-hidden="true">
      <span className="text-amber-500">{'★'.repeat(full)}</span>
      <span className="text-slate-300">{'★'.repeat(5 - full)}</span>
    </span>
  );
}

const fmtDate = (d: string | null) => {
  if (!d) return '';
  const date = new Date(`${String(d).slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

/** Ratings & reviews block on the product page. */
export function ProductReviews({ productId, productName, summary }: { productId: number; productName: string; summary: ReviewSummary }) {
  const { average, count, breakdown, items } = summary;
  return (
    <section aria-labelledby="reviews-heading" className="border-t border-slate-200 pt-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="reviews-heading" className="text-h3 font-bold md:text-h2">
            Ratings &amp; reviews
          </h2>
          {count ? (
            <p className="mt-2 flex items-center gap-2 text-small text-slate-600">
              <Stars value={average} />
              <span className="font-semibold text-slate-900">{average.toFixed(1)}</span> out of 5 · {count} review{count === 1 ? '' : 's'}
            </p>
          ) : (
            <p className="mt-2 text-small text-slate-600">No reviews yet. Bought this? Tell others how it works for you.</p>
          )}
        </div>
        <WriteReview productId={productId} productName={productName} />
      </div>

      {count ? (
        <div className="mt-6 grid gap-8 lg:grid-cols-[18rem_1fr]">
          <div className="space-y-2" aria-label="Rating breakdown">
            {[5, 4, 3, 2, 1].map((n) => {
              const c = breakdown[String(n)] ?? 0;
              return (
                <div key={n} className="flex items-center gap-3 text-small">
                  <span className="w-8 text-slate-700">{n} ★</span>
                  <span className="h-2 flex-1 rounded-full bg-slate-100">
                    <span className="block h-2 rounded-full bg-amber-400" style={{ width: `${count ? (c / count) * 100 : 0}%` }} />
                  </span>
                  <span className="w-8 text-right text-slate-500">{c}</span>
                </div>
              );
            })}
          </div>
          <ul className="space-y-4">
            {items.map((r) => (
              <li key={r.id} className="rounded-2xl border border-slate-200 p-4 md:p-5">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <Stars value={r.rating} size="text-small" />
                  <span className="sr-only">{r.rating} out of 5 stars</span>
                  {r.title ? <span className="font-semibold text-slate-900">{r.title}</span> : null}
                </div>
                {r.review ? <p className="mt-2 whitespace-pre-line text-slate-700">{r.review}</p> : null}
                <p className="mt-3 text-caption text-slate-500">
                  {r.name}
                  {r.city ? `, ${r.city}` : ''}
                  {r.date ? ` · ${fmtDate(r.date)}` : ''}
                </p>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
