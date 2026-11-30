import type { Metadata } from 'next';
import { Icon } from '@/components/icons/Icon';
import { Breadcrumbs } from '@/components/seo/Breadcrumbs';
import { Container } from '@/components/ui/Container';
import { PageHeader } from '@/components/ui/PageHeader';
import { ProductCard } from '@/components/ui/ProductCard';
import { guidesPromo } from '@/data/home';
import { getProductsByCategory } from '@/lib/catalog';
import { buildMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({
    title: 'Business Guides & Formula Books',
    description:
      'The Right Human 399+ Business Complete Guide and formula books: compare business ideas, investment, margins and recipes before you invest.',
    path: '/business-guides',
  });
}

const insideGuide = [
  { icon: 'sparkles' as const, title: 'Business ideas', text: '399+ small business ideas explained in simple language.' },
  { icon: 'rupee' as const, title: 'Investment & margins', text: 'How much you need to start and what you can earn per unit.' },
  { icon: 'wrench' as const, title: 'Machines & raw material', text: 'Exactly what to buy, and what to skip.' },
  { icon: 'flask' as const, title: 'Formulas & recipes', text: 'Formula books for ice candy, jelly, ice cream and drinks.' },
];

export default async function BusinessGuidesPage() {
  const guides = await getProductsByCategory('business-guides');
  return (
    <>
      <PageHeader title="Business Guides & Formula Books" intro={guidesPromo.description}>
        <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: 'Business Guides', path: '/business-guides' }]} />
      </PageHeader>

      <section aria-labelledby="inside-heading" className="py-10 md:py-14">
        <Container>
          <h2 id="inside-heading" className="text-h2 font-bold">
            What you’ll learn
          </h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {insideGuide.map((item) => (
              <li key={item.title} className="rounded-2xl bg-surface p-5">
                <Icon name={item.icon} size={24} className="text-accent-700" />
                <h3 className="mt-3 font-bold">{item.title}</h3>
                <p className="mt-1 text-small text-slate-600">{item.text}</p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section aria-labelledby="guides-list-heading" className="bg-surface py-10 md:py-14">
        <Container>
          <h2 id="guides-list-heading" className="mb-6 text-h2 font-bold">
            Guides & formula books
          </h2>
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4">
            {guides.map((p) => (
              <li key={p.slug}>
                <ProductCard product={p} />
              </li>
            ))}
          </ul>
        </Container>
      </section>
    </>
  );
}
