'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { ProductCard } from '@/components/ui/ProductCard';
import { SectionHeader } from '@/components/ui/SectionHeader';
import type { ProductCardData } from '@/types/catalog';

const STEP = 12;

/** "All Products" at the end of Home (as in the old app): shows 12, then more as the visitor scrolls. */
export function AllProducts({ products }: { products: ProductCardData[] }) {
  const [shown, setShown] = useState(STEP);
  const sentinel = useRef<HTMLDivElement>(null);
  const more = shown < products.length;

  useEffect(() => {
    const el = sentinel.current;
    if (!el || !more) return;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) setShown((n) => n + STEP);
    }, { rootMargin: '400px' });
    io.observe(el);
    return () => io.disconnect();
  }, [more]);

  if (!products.length) return null;
  return (
    <section aria-labelledby="all-heading" className="py-10 md:py-14">
      <Container>
        <SectionHeader id="all-heading" eyebrow={`${products.length} products`} title="All Products" action={{ label: 'View all', href: '/products' }} />
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4">
          {products.slice(0, shown).map((product) => (
            <li key={product.variant_id}>
              <ProductCard product={product} />
            </li>
          ))}
        </ul>
        {more ? (
          <div ref={sentinel} className="mt-6 flex justify-center">
            <Button variant="outline" onClick={() => setShown((n) => n + STEP)}>Show more products</Button>
          </div>
        ) : null}
      </Container>
    </section>
  );
}
