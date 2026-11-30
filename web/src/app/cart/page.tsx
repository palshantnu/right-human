import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Icon } from '@/components/icons/Icon';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Container } from '@/components/ui/Container';
import { PriceTag } from '@/components/ui/PriceTag';
import { whatsappLink } from '@/data/site';
import { getProduct } from '@/lib/catalog';
import { formatINR } from '@/lib/format';
import { buildMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({ title: 'Cart', description: 'Your Right Human cart.', path: '/cart', noIndex: true });
}

/** STATIC MOCKUP: sample items, no cart logic. */
export default async function CartPage() {
  const items = (await Promise.all(['2-nozzle-mini-hydroshield-filling-machine', '399-business-complete-guide'].map(getProduct))).filter(
    (p): p is NonNullable<typeof p> => p !== null,
  );
  const subtotal = items.reduce((sum, p) => sum + p.price, 0);
  const mrpTotal = items.reduce((sum, p) => sum + p.mrp, 0);

  return (
    <Container className="py-8 md:py-12">
      <h1 className="text-h2 font-bold md:text-h1">Your cart</h1>
      <p className="mt-1 text-small text-slate-500">Preview only: online checkout is coming soon. Order on WhatsApp in the meantime.</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        <ul className="space-y-3">
          {items.map((p) => (
            <li key={p.slug}>
              <Card className="flex gap-4">
                <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-surface">
                  <Image src={p.images[0].src} alt={p.images[0].alt} fill sizes="96px" className="object-contain p-2" />
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="font-semibold">
                    <Link href={`/product/${p.slug}`} className="hover:text-primary-700">
                      {p.name}
                    </Link>
                  </h2>
                  <PriceTag price={p.price} mrp={p.mrp} className="mt-1" />
                  <div className="mt-3 flex items-center gap-4">
                    <div className="inline-flex items-center rounded-lg border border-slate-300" aria-label="Quantity">
                      <button type="button" className="p-2 text-slate-600" aria-label="Decrease quantity">
                        <Icon name="minus" size={16} />
                      </button>
                      <span className="w-8 text-center text-small font-semibold">1</span>
                      <button type="button" className="p-2 text-slate-600" aria-label="Increase quantity">
                        <Icon name="plus" size={16} />
                      </button>
                    </div>
                    <button type="button" className="text-small font-semibold text-slate-500 hover:text-accent-700">
                      Remove
                    </button>
                  </div>
                </div>
              </Card>
            </li>
          ))}
        </ul>

        <Card as="section" aria-labelledby="summary-heading" className="h-fit lg:sticky lg:top-24">
          <h2 id="summary-heading" className="text-h3 font-bold">
            Order summary
          </h2>
          <dl className="mt-4 space-y-2 text-small">
            <div className="flex justify-between">
              <dt className="text-slate-600">MRP total</dt>
              <dd className="text-slate-500 line-through">{formatINR(mrpTotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-600">Discount</dt>
              <dd className="font-semibold text-primary-700">− {formatINR(mrpTotal - subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-600">Delivery</dt>
              <dd className="text-slate-600">Calculated at checkout</dd>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-3 text-body font-bold text-ink">
              <dt>Total</dt>
              <dd>{formatINR(subtotal)}</dd>
            </div>
          </dl>
          <label className="mt-5 block text-small font-medium text-slate-700" htmlFor="coupon">
            Coupon code
          </label>
          <div className="mt-1 flex gap-2">
            <input id="coupon" className="h-11 min-w-0 flex-1 rounded-xl border border-slate-300 px-3 text-small" placeholder="Enter code" />
            <Button variant="outline">Apply</Button>
          </div>
          <Button variant="accent" size="lg" fullWidth className="mt-5" aria-disabled="true">
            Proceed to checkout
          </Button>
          <Button href={whatsappLink('Hi Right Human, I want to order the items in my cart.')} variant="whatsapp" size="lg" fullWidth className="mt-3">
            <Icon name="whatsapp" /> Order on WhatsApp
          </Button>
        </Card>
      </div>
    </Container>
  );
}
