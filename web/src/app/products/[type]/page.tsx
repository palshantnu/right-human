import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ListingPage } from '@/components/catalog/ListingPage';
import { asset } from '@/lib/assets';
import { getProductList, getSections, getSitemapEntries, SPECIAL_LISTS } from '@/lib/catalog';
import { buildMetadata } from '@/lib/seo';

type Props = { params: Promise<{ type: string }> };

/** Old URL /products/{type}: today-deal | featured | best | new-arrival | section slug */
export async function generateStaticParams() {
  const { sections } = await getSitemapEntries();
  return [...Object.keys(SPECIAL_LISTS), ...sections].map((type) => ({ type }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { type } = await params;
  const list = await getProductList(type);
  if (!list) return {};
  const title = SPECIAL_LISTS[type] ?? list.title;
  return buildMetadata({
    title: `${title} | Machines & Kits`,
    description: `${title} from Right Human: prices, offers and setup support to start your own business.`,
    path: `/products/${type}`,
    images: list.section?.image ? [{ url: asset('images/sections/category', list.section.image)!, alt: title }] : undefined,
  });
}

export default async function ProductTypePage({ params }: Props) {
  const { type } = await params;
  const [list, sections] = await Promise.all([getProductList(type), getSections()]);
  if (!list) notFound();
  return <ListingPage title={SPECIAL_LISTS[type] ?? list.title} path={`/products/${type}`} active={type} sections={sections} items={list.items} />;
}
