import Image from 'next/image';
import Link from 'next/link';
import { Icon } from '@/components/icons/Icon';
import { discountPercent } from '@/lib/catalog';
import type { Product } from '@/types/catalog';
import { Badge } from './Badge';
import { PriceTag } from './PriceTag';
import { Rating } from './Rating';
import { cn } from './cn';

type ProductCardProps = {
  product: Product;
  categoryName?: string;
  headingLevel?: 'h2' | 'h3';
  className?: string;
};

/**
 * Product tile: light image well, offer badge, title, rating, price/MRP/% off, quick add.
 * The whole card is clickable via a stretched title link; the buttons sit above it.
 * Wishlist and Add are visual only in the UI phase.
 */
export function ProductCard({ product, categoryName, headingLevel = 'h3', className }: ProductCardProps) {
  const Heading = headingLevel;
  const off = discountPercent(product);
  const href = `/product/${product.slug}`;

  return (
    <article
      className={cn(
        'group relative flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-card transition-shadow hover:shadow-card-hover',
        className,
      )}
    >
      <div className="relative aspect-square bg-surface">
        <Image
          src={product.images[0].src}
          alt={product.images[0].alt}
          fill
          sizes="(min-width: 1280px) 280px, (min-width: 768px) 30vw, 45vw"
          className="object-contain p-4 transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div className="absolute top-2.5 left-2.5 flex flex-col items-start gap-1">
          {off >= 5 ? <Badge tone="discount">{off}% OFF</Badge> : null}
          {product.tags.includes('new') ? <Badge tone="new">New</Badge> : null}
          {product.tags.includes('bestseller') && !product.tags.includes('new') ? <Badge tone="bestseller">Bestseller</Badge> : null}
        </div>
        <button
          type="button"
          className="absolute top-2 right-2 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-slate-600 shadow-sm hover:text-accent-700"
          aria-label={`Add ${product.name} to wishlist`}
        >
          <Icon name="heart" size={18} />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-3 md:p-4">
        {categoryName ? <p className="mb-1 text-caption font-medium text-primary-700">{categoryName}</p> : null}
        <Heading className="line-clamp-2 min-h-[2.75em] text-small font-semibold leading-snug text-ink md:text-body md:leading-snug">
          <Link href={href} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-primary-600">
            {product.name}
          </Link>
        </Heading>
        <Rating value={product.rating} count={product.reviewCount} className="mt-1.5" />
        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <PriceTag price={product.price} mrp={product.mrp} />
          <button
            type="button"
            className="relative z-10 shrink-0 rounded-lg border border-primary-700 px-3 py-1.5 text-caption font-bold text-primary-700 hover:bg-primary-50"
            aria-label={`Add ${product.name} to cart`}
          >
            ADD
          </button>
        </div>
      </div>
    </article>
  );
}
