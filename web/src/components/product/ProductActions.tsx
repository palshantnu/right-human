import { Icon } from '@/components/icons/Icon';
import { Button } from '@/components/ui/Button';
import { formatINR } from '@/lib/format';

type Props = { name: string; price: number; mrp: number; whatsappHref: string };

/** Desktop CTA buttons (inline in the buy box). Add to cart / Buy now are visual only. */
export function ProductActions({ whatsappHref }: Props) {
  return (
    <div className="hidden gap-3 lg:grid lg:grid-cols-2">
      <Button variant="outline" size="lg">
        <Icon name="cart" /> Add to cart
      </Button>
      <Button variant="accent" size="lg">
        Buy now
      </Button>
      <Button href={whatsappHref} variant="whatsapp" size="lg" className="col-span-2">
        <Icon name="whatsapp" /> Enquire on WhatsApp
      </Button>
    </div>
  );
}

/** Sticky mobile CTA bar (fixed to the bottom, hidden on desktop). */
export function StickyCtaBar({ name, price, mrp, whatsappHref }: Props) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white px-3 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] shadow-bar lg:hidden">
      <p className="mb-2 flex items-baseline gap-2 truncate text-caption text-slate-600">
        <span className="truncate font-semibold text-ink">{name}</span>
        <span className="shrink-0 font-bold text-ink">{formatINR(price)}</span>
        {mrp > price ? <span className="shrink-0 line-through">{formatINR(mrp)}</span> : null}
      </p>
      <div className="grid grid-cols-[auto_1fr_1fr] gap-2">
        <Button href={whatsappHref} variant="whatsapp" size="md" aria-label="Enquire on WhatsApp" className="px-3.5">
          <Icon name="whatsapp" size={22} />
        </Button>
        <Button variant="outline" size="md">
          Add to cart
        </Button>
        <Button variant="accent" size="md">
          Buy now
        </Button>
      </div>
    </div>
  );
}
