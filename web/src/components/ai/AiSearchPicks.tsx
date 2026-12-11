'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Icon } from '@/components/icons/Icon';
import { aiSearch, openAi, type AiSearchResult } from '@/lib/ai-client';
import { productImage } from '@/lib/assets';
import { formatINR } from '@/lib/format';

/**
 * Search results page: AI reads the search ("pouch machine under 20k", "ice candy ka business")
 * as keywords + budget and shows matching products from the catalogue (POST /api/ai/search).
 */
export function AiSearchPicks({ q }: { q: string }) {
  const [res, setRes] = useState<AiSearchResult | null>(null);

  useEffect(() => {
    let live = true;
    setRes(null);
    aiSearch(q).then((r) => live && setRes(r));
    return () => {
      live = false;
    };
  }, [q]);

  if (!res?.ai || !res.items.length) return null;
  const budget = res.max_price ? `under ${formatINR(res.max_price)}` : res.min_price ? `from ${formatINR(res.min_price)}` : null;
  return (
    <section aria-labelledby="ai-picks" className="mb-8 rounded-2xl border border-slate-200 bg-surface p-4 md:p-5">
      <div className="flex flex-wrap items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-700 text-white">
          <Icon name="sparkles" size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="ai-picks" className="font-semibold text-ink">
            AI picks{budget ? ` ${budget}` : ''}
          </h2>
          {res.reply && (
            <p className="text-small text-accent-600" translate="no">
              {res.reply}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => openAi({ feature: 'product_finder', message: q })}
          className="rounded-full border border-accent-700 px-3 py-1.5 text-small font-semibold text-accent-700 hover:bg-white"
        >
          Ask AI about this
        </button>
      </div>
      <ul className="mt-4 flex gap-3 overflow-x-auto pb-1">
        {res.items.slice(0, 8).map((c) => (
          <li key={c.variant_id} className="w-40 shrink-0">
            <Link href={`/product/show/${c.variant_id}`} className="block overflow-hidden rounded-xl border border-slate-200 bg-white shadow-card hover:shadow-card-hover">
              <span className="relative block aspect-square bg-surface">
                <Image src={productImage(c.image)} alt="" fill sizes="160px" className="object-contain p-2" />
              </span>
              <span className="block space-y-0.5 p-2">
                <span className="line-clamp-2 text-caption font-semibold text-ink">{c.name}</span>
                <span className="block text-small font-bold text-ink">{formatINR(c.price)}</span>
                {c.stock === 'out_of_stock' && <span className="block text-caption font-semibold text-red-700">Out of stock</span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[11px] text-accent-400">Suggested by AI from our catalogue. Check the product page for full details.</p>
    </section>
  );
}
