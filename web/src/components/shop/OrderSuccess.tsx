'use client';

import { useEffect, useState } from 'react';
import { Icon } from '@/components/icons/Icon';
import { useStore } from '@/components/providers/StoreProvider';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { webApi } from '@/lib/client-api';
import { formatINR } from '@/lib/format';

type Summary = {
  id: number;
  order_number: string;
  payment_type: string;
  grand_total: number;
  paid: number;
  remaining: number;
  items: { id: number; product_name: string; quantity: number; unit_price: number }[];
  reward_coupon: { coupan_code: string; coupan_type: string; coupan_value: number; minimum_order_amt_redeem: number; end_date: string } | null;
};

export function OrderSuccess({ orderId }: { orderId: string }) {
  const { ready, loggedIn } = useStore();
  const [data, setData] = useState<Summary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (ready && loggedIn) webApi<Summary>(`/orders/summary/${orderId}`).then(setData).catch((e) => setError(e.message));
  }, [ready, loggedIn, orderId]);

  if (error) return <p className="py-16 text-center text-red-600">{error}</p>;
  if (!data) return <p className="py-16 text-center text-slate-500">Loading…</p>;

  return (
    <Card className="mx-auto max-w-2xl text-center">
      <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary-50 text-primary-700">
        <Icon name="check" size={34} strokeWidth={2.4} />
      </span>
      <h1 className="mt-4 text-h2 font-bold">Thank you! Your order is placed.</h1>
      <p className="mt-2 text-slate-600">Order number <strong className="text-ink">#{data.order_number}</strong> · {data.payment_type}</p>
      <ul className="mt-6 divide-y divide-slate-200 rounded-2xl border border-slate-200 text-left text-small">
        {data.items.map((i) => (
          <li key={i.id} className="flex justify-between gap-3 px-4 py-3"><span>{i.product_name} × {i.quantity}</span><span className="font-semibold">{formatINR(i.unit_price * i.quantity)}</span></li>
        ))}
        <li className="flex justify-between px-4 py-3 font-bold"><span>Total</span><span>{formatINR(data.grand_total)}</span></li>
        {data.paid > 0 ? <li className="flex justify-between px-4 py-3 text-primary-700"><span>Paid online</span><span>{formatINR(data.paid)}</span></li> : null}
        {data.paid > 0 && data.remaining > 0 ? <li className="flex justify-between px-4 py-3"><span>Pay on delivery</span><span>{formatINR(data.remaining)}</span></li> : null}
      </ul>
      {data.reward_coupon ? (
        <div className="mt-6 rounded-2xl border border-dashed border-accent-400 bg-accent-50 p-4">
          <p className="text-small font-bold text-accent-800">You won a coupon!</p>
          <p className="mt-1 text-small">
            Code <strong>{data.reward_coupon.coupan_code}</strong>: {data.reward_coupon.coupan_type === 'fixed' ? formatINR(data.reward_coupon.coupan_value) : `${data.reward_coupon.coupan_value}%`} off on your next order above {formatINR(data.reward_coupon.minimum_order_amt_redeem)} (valid till {data.reward_coupon.end_date.slice(0, 10)}).
          </p>
        </div>
      ) : null}
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button href="/user/dashboard?tab=orders" variant="primary">View my orders</Button>
        <Button href="/products" variant="outline">Continue shopping</Button>
      </div>
    </Card>
  );
}
