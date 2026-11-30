'use client';

import { useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { ProductCard } from '@/components/ui/ProductCard';
import { sortOptions, sortProducts } from '@/lib/catalog';
import type { Product, ProductSort } from '@/types/catalog';

type Props = { products: Product[]; categoryNames: Record<string, string> };

const isSort = (v: string | null): v is ProductSort => sortOptions.some((o) => o.value === v);

/** Product grid with a client-side sort (static data; becomes an API query later). */
export function SortableProductGrid({ products, categoryNames }: Props) {
  const params = useSearchParams();
  const initial = params.get('sort');
  const [sort, setSort] = useState<ProductSort>(isSort(initial) ? initial : 'featured');
  const sorted = useMemo(() => sortProducts(products, sort), [products, sort]);

  return <ProductGridView products={sorted} categoryNames={categoryNames} sort={sort} onSortChange={setSort} />;
}

/** Same markup without interactivity: used as the static/Suspense fallback. */
export function ProductGridView({
  products,
  categoryNames,
  sort = 'featured',
  onSortChange,
}: Props & { sort?: ProductSort; onSortChange?: (s: ProductSort) => void }) {
  return (
    <div>
      <div className="mb-5 flex items-center justify-between gap-3">
        <p className="text-small text-slate-600" aria-live="polite">
          <span className="font-semibold text-ink">{products.length}</span> products
        </p>
        <label className="flex items-center gap-2 text-small text-slate-600">
          <span className="hidden sm:inline">Sort by</span>
          <select
            value={sort}
            onChange={(e) => onSortChange?.(e.target.value as ProductSort)}
            className="h-10 rounded-xl border border-slate-300 bg-white px-3 pr-8 text-small font-semibold text-ink"
            aria-label="Sort products"
          >
            {sortOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4">
        {products.map((product) => (
          <li key={product.slug}>
            <ProductCard product={product} categoryName={categoryNames[product.category]} headingLevel="h2" />
          </li>
        ))}
      </ul>
    </div>
  );
}
