'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { formatINR } from '@/lib/format';

export type ReferralData = {
  name: string;
  active: boolean;
  commission_percent: number;
  ref_code: string;
  ref_url: string;
  totals: { customers: number; purchases: number; earned: number; paid: number; pending: number };
  customers: { name: string; phone: string; joined_at: string | null; orders: number; spent: number }[];
  commissions: { id: number; order_number: string | null; order_amount: number; percent: number; amount: number; status: number; status_label: string; created_at: string | null; paid_at: string | null; name: string | null }[];
};

const STATUS_STYLE: Record<string, string> = {
  pending: 'bg-amber-50 text-amber-800',
  earned: 'bg-emerald-50 text-emerald-800',
  paid: 'bg-primary-50 text-primary-800',
  cancelled: 'bg-slate-100 text-slate-600',
};
const STATUS_TEXT: Record<string, string> = { pending: 'Waiting for delivery', earned: 'Earned', paid: 'Paid', cancelled: 'Cancelled' };
const day = (d: string | null) => (d ? String(d).slice(0, 10) : '');

function Stat({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
      <p className="text-caption text-slate-500">{label}</p>
      <p className="mt-1 text-h3 font-bold text-ink">{value}</p>
      {hint ? <p className="mt-0.5 text-caption text-slate-500">{hint}</p> : null}
    </div>
  );
}

/** Partner's "Refer & Earn": link to share, people who joined, their purchases and the commission. */
export function ReferEarn({ data }: { data: ReferralData }) {
  const [copied, setCopied] = useState(false);
  const message = `Start your own business with Right Human. Join with my link: ${data.ref_url}`;
  async function copy() {
    await navigator.clipboard.writeText(data.ref_url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-h2 font-bold">Refer &amp; Earn</h1>
        <p className="mt-1 text-small text-slate-600">
          Share your link. When someone new joins with it, you earn <strong>{data.commission_percent}%</strong> of every order they place, once it is delivered.
        </p>
      </div>
      {!data.active ? <p className="rounded-xl bg-amber-50 px-4 py-3 text-small text-amber-800">Your partner account is paused. New customers are not added through your link right now.</p> : null}

      <div className="rounded-2xl border border-primary-200 bg-primary-50 p-4 md:p-5">
        <p className="text-small font-semibold text-primary-900">Your referral link</p>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <input readOnly value={data.ref_url} aria-label="Your referral link" className="min-w-0 flex-1 rounded-xl border border-primary-200 bg-white px-3 py-2.5 text-body" />
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="md" onClick={copy}>
              {copied ? 'Copied' : 'Copy'}
            </Button>
            <Button href={`https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`} external variant="whatsapp" size="md">
              Share on WhatsApp
            </Button>
          </div>
        </div>
        <p className="mt-2 text-caption text-primary-900/80">Code: {data.ref_code} · Opens the Right Human app if installed, otherwise the website.</p>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Stat label="People joined" value={data.totals.customers} />
        <Stat label="Their purchases" value={formatINR(data.totals.purchases)} />
        <Stat label="Earned (to be paid)" value={formatINR(data.totals.earned)} />
        <Stat label="Paid to you" value={formatINR(data.totals.paid)} />
        <Stat label="Waiting for delivery" value={formatINR(data.totals.pending)} />
      </div>

      <section>
        <h2 className="text-h3 font-bold">People who joined with your link</h2>
        {data.customers.length ? (
          <div className="mt-3 overflow-x-auto rounded-2xl border border-slate-200">
            <table className="min-w-full text-small">
              <thead className="bg-surface text-left text-caption uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Name</th>
                  <th className="px-4 py-2.5">Mobile</th>
                  <th className="px-4 py-2.5">Joined</th>
                  <th className="px-4 py-2.5 text-right">Orders</th>
                  <th className="px-4 py-2.5 text-right">Purchases</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.customers.map((c, i) => (
                  <tr key={`${c.phone}-${i}`}>
                    <td className="px-4 py-2.5">{c.name}</td>
                    <td className="px-4 py-2.5">{c.phone}</td>
                    <td className="px-4 py-2.5">{day(c.joined_at)}</td>
                    <td className="px-4 py-2.5 text-right">{c.orders}</td>
                    <td className="px-4 py-2.5 text-right">{formatINR(c.spent)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-2 text-small text-slate-600">Nobody has joined with your link yet. Share it on WhatsApp to get started.</p>
        )}
      </section>

      <section>
        <h2 className="text-h3 font-bold">Your commission</h2>
        {data.commissions.length ? (
          <div className="mt-3 overflow-x-auto rounded-2xl border border-slate-200">
            <table className="min-w-full text-small">
              <thead className="bg-surface text-left text-caption uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Order</th>
                  <th className="px-4 py-2.5">Customer</th>
                  <th className="px-4 py-2.5 text-right">Order amount</th>
                  <th className="px-4 py-2.5 text-right">Commission</th>
                  <th className="px-4 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.commissions.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-2.5">
                      #{c.order_number}
                      <div className="text-caption text-slate-500">{day(c.created_at)}</div>
                    </td>
                    <td className="px-4 py-2.5">{c.name || 'Customer'}</td>
                    <td className="px-4 py-2.5 text-right">{formatINR(c.order_amount)}</td>
                    <td className="px-4 py-2.5 text-right font-semibold">
                      {formatINR(c.amount)} <span className="text-caption font-normal text-slate-500">({c.percent}%)</span>
                    </td>
                    <td className="px-4 py-2.5">
                      <span className={`rounded-full px-2 py-0.5 text-caption font-semibold ${STATUS_STYLE[c.status_label] ?? ''}`}>{STATUS_TEXT[c.status_label] ?? c.status_label}</span>
                      {c.paid_at ? <div className="text-caption text-slate-500">on {day(c.paid_at)}</div> : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-2 text-small text-slate-600">Commission shows here when someone you referred places an order.</p>
        )}
      </section>
    </div>
  );
}
