import { Container } from '@/components/ui/Container';
import { ProductCard } from '@/components/ui/ProductCard';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { cn } from '@/components/ui/cn';
import type { Product } from '@/types/catalog';

type ProductRailProps = {
  id: string;
  title: string;
  eyebrow?: string;
  products: Product[];
  action?: { label: string; href: string };
  categoryNames?: Record<string, string>;
  tinted?: boolean;
};

/** Horizontal scroll-snap row on mobile, 4-column grid on desktop. */
export function ProductRail({ id, title, eyebrow, products, action, categoryNames, tinted }: ProductRailProps) {
  if (!products.length) return null;
  return (
    <section aria-labelledby={id} className={cn('py-10 md:py-14', tinted && 'bg-surface')}>
      <Container>
        <SectionHeader id={id} title={title} eyebrow={eyebrow} action={action} />
        <ul className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-3 md:gap-5 md:overflow-visible md:px-0 lg:grid-cols-4 md:[&>li:nth-child(n+7)]:hidden lg:[&>li:nth-child(n+5)]:hidden">
          {products.map((product) => (
            <li key={product.slug} className="w-[46%] shrink-0 snap-start sm:w-[31%] md:w-auto">
              <ProductCard product={product} categoryName={categoryNames?.[product.category]} />
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
