import type { Metadata } from 'next';
import { ListingPage } from '@/components/catalog/ListingPage';
import { getProductList, getSections } from '@/lib/catalog';
import { buildMetadata } from '@/lib/seo';

const GUIDES_SECTION = 'formula-book-2'; // FORMULA BOOK section on the old site

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({
    title: 'Business Guides & Formula Books',
    description: 'The Right Human 399+ Business Complete Guide and formula books: compare business ideas, investment, margins and recipes before you invest.',
    path: '/business-guides',
  });
}

export default async function BusinessGuidesPage() {
  const [list, sections] = await Promise.all([getProductList(GUIDES_SECTION), getSections()]);
  return (
    <ListingPage
      title="Business Guides & Formula Books"
      intro="Learn the process, costing and recipes before you invest."
      path="/business-guides"
      active={GUIDES_SECTION}
      sections={sections}
      items={list?.items ?? []}
    />
  );
}
