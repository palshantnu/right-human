import type { ReactNode } from 'react';
import { Suspense } from 'react';
import { CategoryChips } from '@/components/catalog/CategoryChips';
import { ProductGridView, SortableProductGrid } from '@/components/catalog/SortableProductGrid';
import { Breadcrumbs } from '@/components/seo/Breadcrumbs';
import { JsonLd } from '@/components/seo/JsonLd';
import { Container } from '@/components/ui/Container';
import { itemListJsonLd } from '@/lib/structured-data';
import type { ProductCardData, Section } from '@/types/catalog';

type Props = { title: string; intro?: string; path: string; active: string; sections: Section[]; items: ProductCardData[]; before?: ReactNode };

export function ListingPage({ title, intro, path, active, sections, items, before }: Props) {
  return (
    <>
      <JsonLd data={itemListJsonLd(title, items)} />
      <section className="border-b border-slate-200 bg-surface py-6 md:py-10">
        <Container>
          <Breadcrumbs items={[{ name: 'Home', path: '/' }, ...(path === '/products' ? [] : [{ name: 'Products', path: '/products' }]), { name: title, path }]} />
          <h1 className="mt-3 text-h2 font-bold capitalize md:text-h1">{title.toLowerCase()}</h1>
          {intro ? <p className="mt-2 max-w-2xl text-small text-slate-600 md:text-body">{intro}</p> : null}
          <div className="mt-5">
            <CategoryChips sections={sections} active={active} />
          </div>
        </Container>
      </section>
      <Container className="py-6 md:py-10">
        {before}
        <Suspense fallback={<ProductGridView products={items} />}>
          <SortableProductGrid products={items} />
        </Suspense>
      </Container>
    </>
  );
}
