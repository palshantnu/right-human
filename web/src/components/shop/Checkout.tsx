'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { Icon } from '@/components/icons/Icon';
import { useStore } from '@/components/providers/StoreProvider';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { cn } from '@/components/ui/cn';
import { ApiError } from '@/lib/api';
import { productImage } from '@/lib/assets';
import { staffRef } from '@/lib/auth-client';
import { loginUrl, webApi } from '@/lib/client-api';
import { formatINR } from '@/lib/format';
import { AddressForm, type Address } from './AddressForm';

type Quote = {
  items: { variant_id: number; name: string; image: string | null; quantity: number; price: number; total: number }[];
  subtotal: number;
  shipping: number;
  grand_total: number;
  advance: number;
  payable: number;
  wallet_balance: number;
  coupon: { valid: boolean; code?: string; discount?: number; grand_total?: number; message?: string } | null;
  options: { cod: boolean; partial: boolean; full: boolean; wallet: boolean };
};
type Payment = 'cod' | 'partial' | 'full' | 'wallet';
type PlaceResult = { order_id?: number; razorpay?: { key: string; order_id: string; amount: number; currency: string } };

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void; on: (e: string, cb: (r: unknown) => void) => void };
  }
}

function loadRazorpay(): Promise<boolean> {
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

/** /product/checkout (cart) and /product/Directcheckout/{product} (buy now) */
export function Checkout({ mode, variantId }: { mode: 'cart' | 'direct'; variantId?: number }) {
  const router = useRouter();
  const { ready, loggedIn, user, refreshCart } = useStore();
  const [quote, setQuote] = useState<Quote | null>(null);
  const [addresses, setAddresses] = useState<Address[] | null>(null);
  const [addressId, setAddressId] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const [payment, setPayment] = useState<Payment>('full');
  const [couponInput, setCouponInput] = useState('');
  const [coupon, setCoupon] = useState<string | undefined>();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(
    async (code?: string) => {
      setError(null);
      try {
        const q = await webApi<Quote>('/checkout/quote', { method: 'POST', body: { mode, variant_id: variantId, coupon: code } });
        setQuote(q);
        if (code && !q.coupon?.valid) {
          setCoupon(undefined);
          setError(q.coupon?.message ?? 'Invalid coupon');
        }
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Could not load checkout');
      }
    },
    [mode, variantId],
  );

  useEffect(() => {
    if (!ready) return;
    if (!loggedIn) {
      router.replace(loginUrl(window.location.pathname + window.location.search));
      return;
    }
    load();
    webApi<Address[]>('/addresses').then((list) => {
      setAddresses(list);
      setAddressId(list.find((a) => a.is_default)?.id ?? list[0]?.id ?? null);
      setAdding(list.length === 0);
    });
  }, [ready, loggedIn, load, router]);

  async function applyCoupon() {
    const code = couponInput.trim();
    if (!code) return;
    setCoupon(code);
    if (payment === 'partial') setPayment('full');
    await load(code);
  }

  async function place() {
    if (!addressId) return setError('Please add a delivery address.');
    setBusy(true);
    setError(null);
    try {
      const res = await webApi<PlaceResult>('/checkout/order', {
        method: 'POST',
        body: { mode, variant_id: variantId, address_id: addressId, payment, coupon, staff_id: mode === 'direct' ? staffRef.get() ?? undefined : undefined },
      });
      if (res.order_id) return finish(res.order_id);
      if (!res.razorpay) throw new Error('Payment could not be started');
      if (!(await loadRazorpay()) || !window.Razorpay) throw new Error('Could not load the payment window. Check your connection.');
      const rp = new window.Razorpay({
        key: res.razorpay.key,
        order_id: res.razorpay.order_id,
        amount: res.razorpay.amount,
        currency: res.razorpay.currency,
        name: 'Right Human',
        description: payment === 'partial' ? 'Advance payment' : 'Order payment',
        prefill: { name: user?.name ?? '', contact: user?.phone ?? '', email: user?.email ?? '' },
        theme: { color: '#b5300a' },
        handler: async (r: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
          try {
            const done = await webApi<{ order_id: number }>('/checkout/confirm', { method: 'POST', body: r });
            finish(done.order_id);
          } catch (err) {
            setError(`Payment received but the order could not be confirmed: ${(err as Error).message}. Please contact support with payment id ${r.razorpay_payment_id}.`);
            setBusy(false);
          }
        },
        modal: { ondismiss: () => setBusy(false) },
      });
      rp.on('payment.failed', () => {
        setError('Payment failed. Please try again.');
        setBusy(false);
      });
      rp.open();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not place the order');
      setBusy(false);
    }
  }

  function finish(orderId: number) {
    if (mode === 'cart') refreshCart().catch(() => undefined);
    router.replace(`/product/order/success/${orderId}`);
  }

  if (!ready || !quote || !addresses) {
    return <p className="py-16 text-center text-slate-500">{error ?? 'Loading checkout…'}</p>;
  }

  const options: { id: Payment; title: string; text: string; show: boolean }[] = [
    { id: 'cod', title: 'Cash on delivery', text: `Pay ${formatINR(quote.payable)} when the order arrives`, show: quote.options.cod },
    { id: 'partial', title: `Pay ${formatINR(quote.advance)} advance online`, text: `Rest ${formatINR(quote.grand_total - quote.advance)} on delivery`, show: quote.options.partial },
    { id: 'full', title: 'Pay full amount online', text: `${formatINR(quote.payable)} via UPI, card or net banking`, show: quote.options.full },
    { id: 'wallet', title: 'Pay from wallet', text: `Balance ${formatINR(quote.wallet_balance)}`, show: quote.options.wallet },
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <div className="space-y-6">
        <Card as="section" aria-labelledby="addr-heading">
          <div className="flex items-center justify-between gap-3">
            <h2 id="addr-heading" className="text-h3 font-bold">1. Delivery address</h2>
            {!adding ? <Button size="sm" variant="outline" onClick={() => setAdding(true)}>+ Add new</Button> : null}
          </div>
          {adding ? (
            <div className="mt-4">
              <AddressForm
                onSaved={(a) => {
                  setAddresses((list) => [a, ...(list ?? []).map((x) => (a.is_default ? { ...x, is_default: false } : x))]);
                  setAddressId(a.id);
                  setAdding(false);
                }}
                onCancel={addresses.length ? () => setAdding(false) : undefined}
              />
            </div>
          ) : (
            <ul className="mt-4 space-y-2">
              {addresses.map((a) => (
                <li key={a.id}>
                  <label className={cn('flex cursor-pointer gap-3 rounded-xl border p-3', addressId === a.id ? 'border-primary-700 bg-primary-50' : 'border-slate-200 hover:border-slate-300')}>
                    <input type="radio" name="address" checked={addressId === a.id} onChange={() => setAddressId(a.id)} className="mt-1" />
                    <span className="text-small">
                      <strong className="text-ink">{a.name}</strong> · {a.phone} {a.type ? <span className="ml-1 rounded bg-slate-100 px-1.5 text-caption">{a.type}</span> : null}
                      <span className="block text-slate-600">{[a.address, a.landmark, a.area, a.city, a.state, a.pincode].filter(Boolean).join(', ')}</span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card as="section" aria-labelledby="pay-heading">
          <h2 id="pay-heading" className="text-h3 font-bold">2. Payment</h2>
          <ul className="mt-4 space-y-2">
            {options.filter((o) => o.show).map((o) => (
              <li key={o.id}>
                <label className={cn('flex cursor-pointer gap-3 rounded-xl border p-3', payment === o.id ? 'border-primary-700 bg-primary-50' : 'border-slate-200 hover:border-slate-300')}>
                  <input type="radio" name="payment" checked={payment === o.id} onChange={() => setPayment(o.id)} className="mt-1" />
                  <span className="text-small"><strong className="text-ink">{o.title}</strong><span className="block text-slate-600">{o.text}</span></span>
                </label>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card as="section" aria-labelledby="sum-heading" className="h-fit lg:sticky lg:top-24">
        <h2 id="sum-heading" className="text-h3 font-bold">Order summary</h2>
        <ul className="mt-4 space-y-3">
          {quote.items.map((i) => (
            <li key={i.variant_id} className="flex gap-3">
              <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-surface">
                <Image src={productImage(i.image)} alt="" fill sizes="56px" className="object-contain p-1" />
              </span>
              <span className="min-w-0 flex-1 text-small">
                <span className="line-clamp-2 text-ink">{i.name}</span>
                <span className="text-slate-500">Qty {i.quantity} · {formatINR(i.total)}</span>
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex gap-2">
          <label htmlFor="coupon" className="sr-only">Coupon code</label>
          <input id="coupon" value={couponInput} onChange={(e) => setCouponInput(e.target.value)} placeholder="Coupon code" className="h-10 min-w-0 flex-1 rounded-xl border border-slate-300 px-3 text-small uppercase" />
          <Button size="sm" variant="outline" onClick={applyCoupon}>Apply</Button>
        </div>
        <dl className="mt-4 space-y-2 text-small">
          <div className="flex justify-between"><dt className="text-slate-600">Items</dt><dd>{formatINR(quote.subtotal)}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-600">Delivery</dt><dd>{quote.shipping ? formatINR(quote.shipping) : 'Free'}</dd></div>
          {quote.coupon?.valid ? (
            <div className="flex justify-between text-primary-700"><dt>Coupon {quote.coupon.code}</dt><dd>− {formatINR(quote.coupon.discount ?? 0)}</dd></div>
          ) : null}
          <div className="flex justify-between border-t border-slate-200 pt-3 text-body font-bold text-ink"><dt>Total</dt><dd>{formatINR(quote.payable)}</dd></div>
          {payment === 'partial' && quote.options.partial ? (
            <div className="flex justify-between font-semibold text-accent-800"><dt>Pay now</dt><dd>{formatINR(quote.advance)}</dd></div>
          ) : null}
        </dl>
        {error ? <p role="alert" className="mt-4 rounded-xl bg-red-50 px-3 py-2 text-small text-red-700">{error}</p> : null}
        <Button variant="accent" size="lg" fullWidth className="mt-5" onClick={place} disabled={busy || adding || !addressId}>
          {busy ? 'Please wait…' : payment === 'cod' || payment === 'wallet' ? 'Place order' : 'Pay & place order'}
        </Button>
        <p className="mt-3 flex items-center justify-center gap-1.5 text-caption text-slate-500"><Icon name="lock" size={14} /> Secure payments by Razorpay</p>
      </Card>
    </div>
  );
}
