import type { Metadata } from 'next';
import { Suspense } from 'react';
import { CategoryChips } from '@/components/catalog/CategoryChips';
import { ProductGridView, SortableProductGrid } from '@/components/catalog/SortableProductGrid';
import { Breadcrumbs } from '@/components/seo/Breadcrumbs';
import { JsonLd } from '@/components/seo/JsonLd';
import { Container } from '@/components/ui/Container';
import { getCategories, getProducts } from '@/lib/catalog';
import { buildMetadata } from '@/lib/seo';
import { itemListJsonLd } from '@/lib/structured-data';

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({
    title: 'All Products: Business Machines, Raw Material & Guides',
    description:
      'Shop business machines, raw material and business guides from Right Human: filling machines, RO plants, ice candy kits, bingsu machines, batch code printers and more.',
    path: '/products',
  });
}

export default async function ProductsPage() {
  const [products, categories] = await Promise.all([getProducts(), getCategories()]);
  const categoryNames = Object.fromEntries(categories.map((c) => [c.slug, c.shortName]));

  return (
    <>
      <JsonLd data={itemListJsonLd('All products', products)} />
      <section className="border-b border-slate-200 bg-surface py-6 md:py-10">
        <Container>
          <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: 'All Products', path: '/products' }]} />
          <h1 className="mt-3 text-h2 font-bold md:text-h1">All Products</h1>
          <p className="mt-2 max-w-2xl text-small text-slate-600 md:text-body">
            Machines, raw material and guides to start and grow your small business.
          </p>
          <div className="mt-5">
            <CategoryChips categories={categories} active="all" />
          </div>
        </Container>
      </section>
      <Container className="py-6 md:py-10">
        <Suspense fallback={<ProductGridView products={products} categoryNames={categoryNames} />}>
          <SortableProductGrid products={products} categoryNames={categoryNames} />
        </Suspense>
      </Container>
    </>
  );
}
