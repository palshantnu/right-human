import Image from 'next/image';
import Link from 'next/link';
import { AddButton, WishlistButton } from '@/components/product/CardActions';
import { productImage } from '@/lib/assets';
import { productHref } from '@/lib/catalog';
import type { ProductCardData } from '@/types/catalog';
import { Badge } from './Badge';
import { PriceTag } from './PriceTag';
import { cn } from './cn';

type ProductCardProps = {
  product: ProductCardData;
  headingLevel?: 'h2' | 'h3';
  className?: string;
  priority?: boolean;
};

/** Product tile: image well, offer badge, title, price/MRP/% off, wishlist + quick add (both live). */
export function ProductCard({ product, headingLevel = 'h3', className, priority = false }: ProductCardProps) {
  const Heading = headingLevel;
  const href = productHref(product.variant_id);
  const soldOut = product.stock < 1;

  return (
    <article className={cn('group relative flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-card transition-shadow hover:shadow-card-hover', className)}>
      <div className="relative aspect-square bg-surface">
        <Image
          src={productImage(product.image)}
          alt={product.name}
          fill
          priority={priority}
          sizes="(min-width: 1280px) 280px, (min-width: 768px) 30vw, 45vw"
          className="object-contain p-3 transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div className="absolute top-2.5 left-2.5 flex flex-col items-start gap-1">
          {product.discount >= 5 ? <Badge tone="discount">{product.discount}% OFF</Badge> : null}
          {product.advance_amount > 0 ? <Badge tone="new">Book @ ₹{product.advance_amount.toLocaleString('en-IN')}</Badge> : null}
        </div>
        <WishlistButton variantId={product.variant_id} name={product.name} className="absolute top-2 right-2 z-10" />
      </div>

      <div className="flex flex-1 flex-col p-3 md:p-4">
        <Heading className="line-clamp-2 min-h-[2.75em] text-small font-semibold leading-snug text-ink md:text-body md:leading-snug">
          <Link href={href} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:rounded-2xl focus-visible:after:ring-2 focus-visible:after:ring-primary-600">
            {product.name}
          </Link>
        </Heading>
        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <PriceTag price={product.price} mrp={product.mrp} />
          <AddButton variantId={product.variant_id} name={product.name} disabled={soldOut} />
        </div>
      </div>
    </article>
  );
}
