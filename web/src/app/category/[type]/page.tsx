import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Breadcrumbs } from '@/components/seo/Breadcrumbs';
import { Container } from '@/components/ui/Container';
import { asset } from '@/lib/assets';
import { getCategory, getSitemapEntries } from '@/lib/catalog';
import { buildMetadata } from '@/lib/seo';

type Props = { params: Promise<{ type: string }> };

/** Old URL /category/{type}: a section category with its sub-sections */
export async function generateStaticParams() {
  const { categories } = await getSitemapEntries();
  return categories.map((type) => ({ type }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { type } = await params;
  const cat = await getCategory(type);
  if (!cat) return {};
  return buildMetadata({ title: `${cat.name} | Shop by Business`, description: `Explore ${cat.name} categories at Right Human.`, path: `/category/${type}` });
}

export default async function CategoryPage({ params }: Props) {
  const { type } = await params;
  const cat = await getCategory(type);
  if (!cat) notFound();
  return (
    <>
      <section className="border-b border-slate-200 bg-surface py-6 md:py-10">
        <Container>
          <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: cat.name, path: `/category/${type}` }]} />
          <h1 className="mt-3 text-h2 font-bold md:text-h1">{cat.name}</h1>
        </Container>
      </section>
      <Container className="py-8 md:py-12">
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-5 lg:grid-cols-5">
          {cat.sections.map((s) => (
            <li key={s.id}>
              <Link href={`/products/${s.slug}`} className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-card hover:shadow-card-hover">
                <span className="relative aspect-square bg-surface">
                  <Image src={asset('images/sections/category', s.image) ?? '/images/products/detail.svg'} alt="" fill sizes="(min-width: 1024px) 20vw, 45vw" className="object-contain p-3 transition-transform group-hover:scale-105" />
                </span>
                <h2 className="p-3 text-small font-bold capitalize text-ink">{s.name.toLowerCase()}</h2>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </>
  );
}
