import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { CategoryChips } from '@/components/catalog/CategoryChips';
import { ProductGridView, SortableProductGrid } from '@/components/catalog/SortableProductGrid';
import { Icon } from '@/components/icons/Icon';
import { Breadcrumbs } from '@/components/seo/Breadcrumbs';
import { JsonLd } from '@/components/seo/JsonLd';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { whatsappLink } from '@/data/site';
import { getCategories, getCategory, getCategoryStartingPrice, getProductsByCategory } from '@/lib/catalog';
import { formatINR } from '@/lib/format';
import { absoluteUrl, buildMetadata } from '@/lib/seo';
import { itemListJsonLd } from '@/lib/structured-data';

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export async function generateStaticParams() {
  return (await getCategories()).map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategory(slug);
  if (!category) return {};
  return buildMetadata({
    title: `${category.name} Machines & Kits`,
    description: category.description,
    path: `/category/${category.slug}`,
    images: [{ url: absoluteUrl(category.image), alt: category.name }],
  });
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  const category = await getCategory(slug);
  if (!category) notFound();

  const [products, categories, from] = await Promise.all([
    getProductsByCategory(category.slug),
    getCategories(),
    getCategoryStartingPrice(category.slug),
  ]);
  const categoryNames = Object.fromEntries(categories.map((c) => [c.slug, c.shortName]));

  return (
    <>
      <JsonLd data={itemListJsonLd(category.name, products)} />
      <section className="border-b border-slate-200 bg-surface">
        <Container className="grid items-center gap-6 py-6 md:grid-cols-[1.5fr_1fr] md:py-10">
          <div>
            <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: 'All Products', path: '/products' }, { name: category.name, path: `/category/${category.slug}` }]} />
            <h1 className="mt-3 text-h2 font-bold md:text-h1">{category.name}</h1>
            <p className="mt-2 max-w-xl text-small text-slate-600 md:text-body">{category.description}</p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              {from ? (
                <span className="rounded-full bg-white px-3 py-1.5 text-small font-semibold text-primary-800 shadow-card">
                  Start from {formatINR(from)}
                </span>
              ) : null}
              <Button href={whatsappLink(`Hi Right Human, I want to start a ${category.name} business. Please guide me.`)} variant="whatsapp" size="sm">
                <Icon name="whatsapp" size={18} /> Get expert advice
              </Button>
            </div>
          </div>
          <div className="relative hidden aspect-[4/3] md:block">
            <Image src={category.image} alt="" fill sizes="33vw" className="object-contain" />
          </div>
        </Container>
        <Container className="pb-5">
          <CategoryChips categories={categories} active={category.slug} />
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
