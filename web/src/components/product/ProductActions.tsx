'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Icon } from '@/components/icons/Icon';
import { useStore } from '@/components/providers/StoreProvider';
import { Button } from '@/components/ui/Button';
import { staffRef } from '@/lib/auth-client';
import { formatINR } from '@/lib/format';

type Props = { productId: number; variantId: number; name: string; price: number; mrp: number; inStock: boolean; whatsappHref: string; staffId?: string | null };

function useActions({ productId, variantId, inStock }: Props) {
  const router = useRouter();
  const { addToCart, requireLogin, notify } = useStore();
  return {
    add: () => (inStock ? addToCart(variantId) : notify('error', 'This product is out of stock')),
    buy: () => {
      if (!inStock) return notify('error', 'This product is out of stock');
      if (requireLogin()) router.push(`/product/Directcheckout/${productId}?variant=${variantId}`);
      return undefined;
    },
  };
}

/** Remembers the staff id from /product/show/{id}/{staff} links (credited on buy-now orders). */
export function StaffRef({ staffId }: { staffId?: string | null }) {
  useEffect(() => {
    if (staffId) staffRef.set(staffId);
  }, [staffId]);
  return null;
}

/** Desktop buttons in the buy box */
export function ProductActions(props: Props) {
  const { add, buy } = useActions(props);
  return (
    <div className="hidden gap-3 lg:grid lg:grid-cols-2">
      <Button variant="outline" size="lg" onClick={add} disabled={!props.inStock}>
        <Icon name="cart" /> {props.inStock ? 'Add to cart' : 'Out of stock'}
      </Button>
      <Button variant="accent" size="lg" onClick={buy} disabled={!props.inStock}>
        Buy now
      </Button>
      <Button href={props.whatsappHref} variant="whatsapp" size="lg" className="col-span-2">
        <Icon name="whatsapp" /> Enquire on WhatsApp
      </Button>
    </div>
  );
}

/** Sticky mobile CTA bar */
export function StickyCtaBar(props: Props) {
  const { add, buy } = useActions(props);
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white px-3 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] shadow-bar lg:hidden">
      <p className="mb-2 flex items-baseline gap-2 truncate text-caption text-slate-600">
        <span className="truncate font-semibold text-ink">{props.name}</span>
        <span className="shrink-0 font-bold text-ink">{formatINR(props.price)}</span>
        {props.mrp > props.price ? <span className="shrink-0 line-through">{formatINR(props.mrp)}</span> : null}
      </p>
      <div className="grid grid-cols-[auto_1fr_1fr] gap-2">
        <Button href={props.whatsappHref} variant="whatsapp" size="md" aria-label="Enquire on WhatsApp" className="px-3.5">
          <Icon name="whatsapp" size={22} />
        </Button>
        <Button variant="outline" size="md" onClick={add} disabled={!props.inStock}>
          Add to cart
        </Button>
        <Button variant="accent" size="md" onClick={buy} disabled={!props.inStock}>
          Buy now
        </Button>
      </div>
    </div>
  );
}
