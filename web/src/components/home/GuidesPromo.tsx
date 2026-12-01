import Image from 'next/image';
import { Icon } from '@/components/icons/Icon';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { PriceTag } from '@/components/ui/PriceTag';
import { productImage } from '@/lib/assets';
import { productHref } from '@/lib/catalog';
import type { ProductDetail } from '@/types/catalog';

type Props = {
  promo: { eyebrow: string; title: string; description: string; points: string[]; cta: { label: string; href: string } };
  product: ProductDetail | null;
};

export function GuidesPromo({ promo, product }: Props) {
  return (
    <section aria-labelledby="guides-heading" className="py-10 md:py-14">
      <Container>
        <div className="grid items-center gap-8 overflow-hidden rounded-3xl bg-accent-50 p-6 md:grid-cols-[1fr_1.2fr] md:p-12">
          <div className="relative mx-auto aspect-square w-full max-w-sm">
            <Image src={product ? productImage(product.variant.image) : '/images/products/guide-book.svg'} alt={product?.product.name ?? promo.title} fill sizes="(min-width: 768px) 40vw, 90vw" className="object-contain" />
          </div>
          <div>
            <p className="inline-flex items-center gap-1.5 text-caption font-bold uppercase tracking-wider text-accent-800">
              <Icon name="book" size={16} /> {promo.eyebrow}
            </p>
            <h2 id="guides-heading" className="mt-2 text-h2 font-bold md:text-h1">{promo.title}</h2>
            <p className="mt-3 text-small text-slate-700 md:text-body">{promo.description}</p>
            <ul className="mt-5 grid gap-2 sm:grid-cols-2">
              {promo.points.map((point) => (
                <li key={point} className="flex items-start gap-2 text-small text-slate-800">
                  <Icon name="check" size={18} className="mt-0.5 shrink-0 text-accent-700" strokeWidth={2.2} />
                  {point}
                </li>
              ))}
            </ul>
            {product ? <PriceTag price={product.variant.price} mrp={product.variant.mrp} size="lg" className="mt-6" /> : null}
            <div className="mt-6 flex flex-wrap gap-3">
              {product ? (
                <Button href={productHref(product.variant.id)} variant="accent" size="lg">
                  Get the guide
                </Button>
              ) : null}
              <Button href={promo.cta.href} variant="outline" size="lg">
                {promo.cta.label}
              </Button>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
