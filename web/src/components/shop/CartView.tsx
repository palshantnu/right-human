'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Icon } from '@/components/icons/Icon';
import { useStore } from '@/components/providers/StoreProvider';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { productImage } from '@/lib/assets';
import { productHref } from '@/lib/catalog';
import { loginUrl } from '@/lib/client-api';
import { formatINR } from '@/lib/format';

export function CartView() {
  const { ready, loggedIn, cart, changeQty, removeFromCart } = useStore();

  if (!ready || (loggedIn && !cart)) return <p className="py-16 text-center text-slate-500">Loading your cart…</p>;
  if (!loggedIn) {
    return (
      <Card className="mx-auto max-w-md text-center">
        <p className="text-body text-slate-700">Please sign in to see your cart.</p>
        <Button href={loginUrl('/cart')} variant="primary" className="mt-4">Sign in</Button>
      </Card>
    );
  }
  if (!cart?.items.length) {
    return (
      <Card className="mx-auto max-w-md text-center">
        <Icon name="cart" size={36} className="mx-auto text-slate-400" />
        <p className="mt-3 text-body text-slate-700">Your cart is empty.</p>
        <Button href="/products" variant="primary" className="mt-4">Start shopping</Button>
      </Card>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <ul className="space-y-3">
        {cart.items.map((item) => (
          <li key={item.variant_id}>
            <Card className="flex gap-4">
              <Link href={productHref(item.variant_id)} className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-surface">
                <Image src={productImage(item.image)} alt={item.name} fill sizes="96px" className="object-contain p-2" />
              </Link>
              <div className="min-w-0 flex-1">
                <h2 className="line-clamp-2 font-semibold">
                  <Link href={productHref(item.variant_id)} className="hover:text-primary-700">{item.name}</Link>
                </h2>
                <p className="mt-1 text-small">
                  <span className="font-bold text-ink">{formatINR(item.price)}</span>
                  {item.mrp > item.price ? <span className="ml-2 text-slate-500 line-through">{formatINR(item.mrp)}</span> : null}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-4">
                  <div className="inline-flex items-center rounded-lg border border-slate-300" role="group" aria-label="Quantity">
                    <button type="button" className="p-2 text-slate-600 hover:text-ink" aria-label="Decrease quantity" onClick={() => changeQty(item.variant_id, 'dec')}>
                      <Icon name="minus" size={16} />
                    </button>
                    <span className="w-8 text-center text-small font-semibold" aria-live="polite">{item.quantity}</span>
                    <button type="button" className="p-2 text-slate-600 hover:text-ink" aria-label="Increase quantity" onClick={() => changeQty(item.variant_id, 'inc')}>
                      <Icon name="plus" size={16} />
                    </button>
                  </div>
                  <button type="button" onClick={() => removeFromCart(item.variant_id)} className="text-small font-semibold text-slate-500 hover:text-accent-700">Remove</button>
                  <span className="ml-auto text-small font-semibold text-ink">{formatINR(item.total)}</span>
                </div>
              </div>
            </Card>
          </li>
        ))}
      </ul>

      <Card as="section" aria-labelledby="summary-heading" className="h-fit lg:sticky lg:top-24">
        <h2 id="summary-heading" className="text-h3 font-bold">Order summary</h2>
        <dl className="mt-4 space-y-2 text-small">
          <div className="flex justify-between"><dt className="text-slate-600">Items ({cart.count})</dt><dd>{formatINR(cart.subtotal)}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-600">Delivery</dt><dd>{cart.shipping ? formatINR(cart.shipping) : 'Free'}</dd></div>
          <div className="flex justify-between border-t border-slate-200 pt-3 text-body font-bold text-ink"><dt>Total</dt><dd>{formatINR(cart.total)}</dd></div>
        </dl>
        {cart.advance > 0 ? <p className="mt-3 rounded-xl bg-primary-50 px-3 py-2 text-caption text-primary-800">Book with just {formatINR(cart.advance)} advance at checkout.</p> : null}
        <Button href="/product/checkout" variant="accent" size="lg" fullWidth className="mt-5">Proceed to checkout</Button>
      </Card>
    </div>
  );
}

export function WishlistView() {
  const { ready, loggedIn, wishlist, toggleWishlist, addToCart } = useStore();
  if (!ready) return null;
  if (!loggedIn) {
    return (
      <Card className="mx-auto max-w-md text-center">
        <p className="text-body text-slate-700">Please sign in to see your wishlist.</p>
        <Button href={loginUrl('/wishlist')} variant="primary" className="mt-4">Sign in</Button>
      </Card>
    );
  }
  if (!wishlist.length) {
    return (
      <Card className="mx-auto max-w-md text-center">
        <Icon name="heart" size={36} className="mx-auto text-slate-400" />
        <p className="mt-3 text-body text-slate-700">Your wishlist is empty.</p>
        <Button href="/products" variant="primary" className="mt-4">Browse products</Button>
      </Card>
    );
  }
  return (
    <ul className="grid gap-3 md:grid-cols-2">
      {wishlist.map((w) => (
        <li key={w.variant_id}>
          <Card className="flex gap-4">
            <Link href={productHref(w.variant_id)} className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-surface">
              <Image src={productImage(w.image)} alt={w.name} fill sizes="96px" className="object-contain p-2" />
            </Link>
            <div className="min-w-0 flex-1">
              <Link href={productHref(w.variant_id)} className="line-clamp-2 font-semibold hover:text-primary-700">{w.name}</Link>
              <p className="mt-1 text-small font-bold text-ink">{formatINR(w.price)}</p>
              <div className="mt-3 flex gap-3">
                <Button size="sm" variant="primary" onClick={() => addToCart(w.variant_id)} disabled={w.stock < 1}>{w.stock < 1 ? 'Out of stock' : 'Add to cart'}</Button>
                <Button size="sm" variant="ghost" onClick={() => toggleWishlist(w.variant_id)}>Remove</Button>
              </div>
            </div>
          </Card>
        </li>
      ))}
    </ul>
  );
}
