import type { Metadata } from 'next';
import { AiSearchPicks } from '@/components/ai/AiSearchPicks';
import { ListingPage } from '@/components/catalog/ListingPage';
import { apiGetData } from '@/lib/api';
import { getProductList, getSections } from '@/lib/catalog';
import { buildMetadata } from '@/lib/seo';
import type { ProductList } from '@/types/catalog';

type Props = { searchParams: Promise<{ q?: string }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { q } = await searchParams;
  return buildMetadata({
    title: q ? `Search results for “${q}”` : 'All Products: Business Machines, Raw Material & Guides',
    description: 'Shop business machines, raw material and business guides from Right Human: filling machines, RO plants, ice candy kits, bingsu machines, batch code printers and more.',
    path: '/products',
    noIndex: Boolean(q),
  });
}

/** All products (+ header search via ?q=) */
export default async function ProductsPage({ searchParams }: Props) {
  const { q } = await searchParams;
  const [list, sections] = await Promise.all([
    q
      ? apiGetData<ProductList>(`/api/web/products/new-arrival?q=${encodeURIComponent(q.slice(0, 100))}`, { revalidate: 60 }).catch(() => null)
      : getProductList('new-arrival'),
    getSections(),
  ]);
  return (
    <ListingPage
      title={q ? `Results for “${q}”` : 'All Products'}
      intro={q ? undefined : 'Machines, raw material and guides to start and grow your small business.'}
      path="/products"
      active="all"
      sections={sections}
      items={list?.items ?? []}
      before={q ? <AiSearchPicks q={q.slice(0, 200)} /> : undefined}
    />
  );
}
