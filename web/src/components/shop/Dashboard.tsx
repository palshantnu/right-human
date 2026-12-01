'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { TextField } from '@/components/forms/FormField';
import { Icon, type IconKey } from '@/components/icons/Icon';
import { useStore } from '@/components/providers/StoreProvider';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { cn } from '@/components/ui/cn';
import { ApiError } from '@/lib/api';
import { productImage } from '@/lib/assets';
import { productHref } from '@/lib/catalog';
import { loginUrl, webApi } from '@/lib/client-api';
import { formatINR } from '@/lib/format';
import { AddressForm, type Address } from './AddressForm';

type DashboardData = {
  user: { id: number; name: string | null; email: string | null; phone: string | null; wallet_amt: number; referalmlmuniqueid: string | null; activate: number };
  stats: { total_spent: number; orders: number; wishlist: number; referrals: number; active_referrals: number; pairs: number };
  referrals: { id: number; name: string | null; phone: string; referalmlmuniqueid: string | null; activate: number; created_at: string | null }[];
  withdrawals: { id: number; amount: string; status: number; datetime: string; bankaccountnumber: string }[];
  coupons: { id: number; coupan_code: string; coupan_type: string; coupan_value: number; minimum_order_amt_redeem: number; end_date: string; scratch_coupan: number; status: number }[];
};
type OrderRow = { id: number; order_number: string; product_name: string; variant_id: number; quantity: number; unit_price: number; product_img: string | null; status_label: string; cancellable: boolean; created_at: string | null; payment_type: string };
type Orders = { data: OrderRow[]; current_page: number; last_page: number; total: number };

const TABS: { id: string; label: string; icon: IconKey }[] = [
  { id: 'overview', label: 'Overview', icon: 'home' },
  { id: 'orders', label: 'My orders', icon: 'package' },
  { id: 'addresses', label: 'Addresses', icon: 'map-pin' },
  { id: 'wallet', label: 'Wallet & referrals', icon: 'rupee' },
  { id: 'coupons', label: 'My coupons', icon: 'sparkles' },
  { id: 'profile', label: 'Profile', icon: 'user' },
];

/** /user/dashboard (UserController@index + order/vieworder/cancelorder + addresses) */
export function Dashboard() {
  const router = useRouter();
  const params = useSearchParams();
  const tab = TABS.some((t) => t.id === params.get('tab')) ? (params.get('tab') as string) : 'overview';
  const { ready, loggedIn, logout } = useStore();
  const [data, setData] = useState<DashboardData | null>(null);

  const reload = useCallback(() => webApi<DashboardData>('/account').then(setData).catch(() => undefined), []);
  useEffect(() => {
    if (!ready) return;
    if (!loggedIn) router.replace(loginUrl('/user/dashboard'));
    else reload();
  }, [ready, loggedIn, router, reload]);

  if (!data) return <p className="py-16 text-center text-slate-500">Loading your account…</p>;

  return (
    <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
      <Card className="h-fit" padded={false}>
        <div className="border-b border-slate-200 p-5">
          <p className="font-bold text-ink">{data.user.name || 'Welcome'}</p>
          <p className="text-caption text-slate-500">+91 {data.user.phone}</p>
        </div>
        <nav aria-label="Account" className="p-2">
          <ul>
            {TABS.map((t) => (
              <li key={t.id}>
                <Link href={`/user/dashboard?tab=${t.id}`} aria-current={tab === t.id ? 'page' : undefined} className={cn('flex items-center gap-2 rounded-lg px-3 py-2.5 text-small', tab === t.id ? 'bg-primary-50 font-semibold text-primary-800' : 'text-slate-700 hover:bg-surface')}>
                  <Icon name={t.icon} size={18} /> {t.label}
                </Link>
              </li>
            ))}
            <li><Link href="/user/createmember" className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-small text-slate-700 hover:bg-surface"><Icon name="plus" size={18} /> Add member</Link></li>
            <li><button type="button" onClick={logout} className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-small text-slate-700 hover:bg-surface"><Icon name="arrow-right" size={18} /> Logout</button></li>
          </ul>
        </nav>
      </Card>

      <div className="min-w-0">
        {tab === 'overview' ? <Overview data={data} /> : null}
        {tab === 'orders' ? <OrdersTab /> : null}
        {tab === 'addresses' ? <AddressesTab /> : null}
        {tab === 'wallet' ? <WalletTab data={data} onChange={reload} /> : null}
        {tab === 'coupons' ? <CouponsTab data={data} onChange={reload} /> : null}
        {tab === 'profile' ? <ProfileTab data={data} onChange={reload} /> : null}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
      <p className="text-caption text-slate-500">{label}</p>
      <p className="mt-1 text-h3 font-bold text-ink">{value}</p>
    </div>
  );
}

function Overview({ data }: { data: DashboardData }) {
  return (
    <div className="space-y-6">
      <h1 className="text-h2 font-bold">My account</h1>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <Stat label="Wallet balance" value={formatINR(data.user.wallet_amt)} />
        <Stat label="Total purchase" value={formatINR(data.stats.total_spent)} />
        <Stat label="Orders" value={data.stats.orders} />
        <Stat label="Team members" value={data.stats.referrals} />
        <Stat label="Active members" value={data.stats.active_referrals} />
        <Stat label="Pairs" value={data.stats.pairs} />
      </div>
      {data.user.referalmlmuniqueid ? <p className="text-small text-slate-600">Your referral ID: <strong className="text-ink">{data.user.referalmlmuniqueid}</strong></p> : null}
    </div>
  );
}

function OrdersTab() {
  const { notify } = useStore();
  const [page, setPage] = useState(1);
  const [orders, setOrders] = useState<Orders | null>(null);
  const load = useCallback(() => webApi<Orders>(`/account/orders?page=${page}`).then(setOrders), [page]);
  useEffect(() => {
    load();
  }, [load]);

  async function cancel(id: number) {
    if (!window.confirm('Cancel this order?')) return;
    try {
      await webApi(`/account/orders/${id}/cancel`, { method: 'POST' });
      notify('success', 'Order cancelled');
      load();
    } catch (err) {
      notify('error', (err as Error).message);
    }
  }

  if (!orders) return <p className="text-slate-500">Loading orders…</p>;
  return (
    <section className="space-y-4">
      <h1 className="text-h2 font-bold">My orders</h1>
      {!orders.data.length ? <Card><p className="text-slate-600">You haven’t placed any orders yet.</p><Button href="/products" variant="primary" className="mt-4">Start shopping</Button></Card> : null}
      <ul className="space-y-3">
        {orders.data.map((o) => (
          <li key={o.id}>
            <Card className="flex gap-4">
              <Link href={productHref(o.variant_id)} className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-surface">
                <Image src={productImage(o.product_img)} alt={o.product_name} fill sizes="80px" className="object-contain p-2" />
              </Link>
              <div className="min-w-0 flex-1 text-small">
                <p className="font-semibold text-ink">{o.product_name}</p>
                <p className="text-slate-500">Order #{o.order_number} · {o.created_at?.slice(0, 10) ?? ''} · {o.payment_type}</p>
                <p className="mt-1">Qty {o.quantity} · <strong>{formatINR(o.unit_price * o.quantity)}</strong></p>
                <div className="mt-2 flex items-center gap-3">
                  <span className={cn('rounded-md px-2 py-0.5 text-caption font-semibold', o.status_label === 'Cancelled' ? 'bg-red-50 text-red-700' : 'bg-primary-50 text-primary-800')}>{o.status_label}</span>
                  {o.cancellable ? <button type="button" onClick={() => cancel(o.id)} className="text-caption font-semibold text-slate-500 hover:text-red-600">Cancel order</button> : null}
                </div>
              </div>
            </Card>
          </li>
        ))}
      </ul>
      {orders.last_page > 1 ? (
        <div className="flex items-center justify-between">
          <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
          <span className="text-small text-slate-600">Page {orders.current_page} of {orders.last_page}</span>
          <Button size="sm" variant="outline" disabled={page >= orders.last_page} onClick={() => setPage((p) => p + 1)}>Next</Button>
        </div>
      ) : null}
    </section>
  );
}

function AddressesTab() {
  const { notify } = useStore();
  const [list, setList] = useState<Address[] | null>(null);
  const [editing, setEditing] = useState<Address | 'new' | null>(null);
  const load = useCallback(() => webApi<Address[]>('/addresses').then(setList), []);
  useEffect(() => {
    load();
  }, [load]);

  async function remove(id: number) {
    if (!window.confirm('Delete this address?')) return;
    await webApi(`/addresses/${id}`, { method: 'DELETE' });
    notify('success', 'Address deleted successfully!');
    load();
  }

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between"><h1 className="text-h2 font-bold">Addresses</h1>{!editing ? <Button size="sm" variant="outline" onClick={() => setEditing('new')}>+ Add address</Button> : null}</div>
      {editing ? (
        <Card>
          <AddressForm initial={editing === 'new' ? null : editing} onSaved={() => { setEditing(null); load(); notify('success', 'Address saved successfully!'); }} onCancel={() => setEditing(null)} />
        </Card>
      ) : null}
      <ul className="grid gap-3 md:grid-cols-2">
        {(list ?? []).map((a) => (
          <li key={a.id}>
            <Card className="h-full text-small">
              <p className="font-semibold text-ink">{a.name} {a.is_default ? <span className="ml-1 rounded bg-primary-50 px-1.5 text-caption text-primary-800">Default</span> : null}</p>
              <p className="mt-1 text-slate-600">{[a.address, a.landmark, a.area, a.city, a.state, a.pincode].filter(Boolean).join(', ')}</p>
              <p className="text-slate-600">{a.phone}</p>
              <div className="mt-3 flex gap-3">
                <button type="button" className="font-semibold text-primary-700" onClick={() => setEditing(a)}>Edit</button>
                <button type="button" className="font-semibold text-slate-500 hover:text-red-600" onClick={() => remove(a.id)}>Delete</button>
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </section>
  );
}

function WalletTab({ data, onChange }: { data: DashboardData; onChange: () => void }) {
  const { notify } = useStore();
  const [form, setForm] = useState({ name: '', bankaccountnumber: '', ifsc: '', amount: '' });
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      await webApi('/account/withdrawals', { method: 'POST', body: form });
      notify('success', 'Wallet request send Successfully');
      setForm({ name: '', bankaccountnumber: '', ifsc: '', amount: '' });
      onChange();
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.errors).length) setErrors(err.errors);
      else notify('error', (err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <section className="space-y-6">
      <h1 className="text-h2 font-bold">Wallet & referrals</h1>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <Stat label="Wallet balance" value={formatINR(data.user.wallet_amt)} />
        <Stat label="Team members" value={data.stats.referrals} />
        <Stat label="Pairs" value={data.stats.pairs} />
      </div>
      <Card>
        <h2 className="text-h3 font-bold">Withdraw to bank</h2>
        <form onSubmit={submit} noValidate className="mt-4 grid gap-4 sm:grid-cols-2">
          <TextField label="Account holder name" name="name" value={form.name} onChange={set('name')} error={errors.name?.[0]} />
          <TextField label="Account number" name="bankaccountnumber" inputMode="numeric" value={form.bankaccountnumber} onChange={set('bankaccountnumber')} error={errors.bankaccountnumber?.[0]} />
          <TextField label="IFSC" name="ifsc" value={form.ifsc} onChange={set('ifsc')} error={errors.ifsc?.[0]} />
          <TextField label="Amount (₹)" name="amount" inputMode="numeric" value={form.amount} onChange={set('amount')} error={errors.amount?.[0]} />
          <div className="sm:col-span-2"><Button type="submit" variant="primary" disabled={busy}>{busy ? 'Sending…' : 'Request withdrawal'}</Button></div>
        </form>
      </Card>
      {data.withdrawals.length ? (
        <Card>
          <h2 className="text-h3 font-bold">Withdrawal requests</h2>
          <ul className="mt-3 divide-y divide-slate-200 text-small">
            {data.withdrawals.map((w) => (
              <li key={w.id} className="flex justify-between py-2"><span>{w.datetime?.slice(0, 10)} · A/c …{String(w.bankaccountnumber).slice(-4)}</span><span className="font-semibold">{formatINR(Number(w.amount))} · {Number(w.status) === 1 ? 'Paid' : 'Pending'}</span></li>
            ))}
          </ul>
        </Card>
      ) : null}
      <Card>
        <div className="flex items-center justify-between"><h2 className="text-h3 font-bold">My team</h2><Button href="/user/createmember" size="sm" variant="outline">+ Add member</Button></div>
        {data.referrals.length ? (
          <ul className="mt-3 divide-y divide-slate-200 text-small">
            {data.referrals.map((r) => (
              <li key={r.id} className="flex justify-between py-2"><span>{r.name || 'Member'} · {r.referalmlmuniqueid ?? ''}</span><span className={Number(r.activate) === 1 ? 'font-semibold text-primary-700' : 'text-slate-500'}>{Number(r.activate) === 1 ? 'Active' : 'Inactive'}</span></li>
            ))}
          </ul>
        ) : <p className="mt-3 text-small text-slate-600">No team members yet.</p>}
      </Card>
    </section>
  );
}

function CouponsTab({ data, onChange }: { data: DashboardData; onChange: () => void }) {
  async function scratch(id: number) {
    await webApi(`/account/coupons/${id}/scratch`, { method: 'POST' });
    onChange();
  }
  return (
    <section className="space-y-4">
      <h1 className="text-h2 font-bold">My coupons</h1>
      {!data.coupons.length ? <Card><p className="text-slate-600">No coupons yet. You win coupons on eligible orders.</p></Card> : null}
      <ul className="grid gap-3 md:grid-cols-2">
        {data.coupons.map((c) => (
          <li key={c.id}>
            <Card className="text-small">
              {Number(c.scratch_coupan) === 1 ? (
                <>
                  <p className="text-h3 font-bold text-accent-800">{c.coupan_code}</p>
                  <p className="mt-1">{c.coupan_type === 'fixed' ? formatINR(c.coupan_value) : `${c.coupan_value}%`} off above {formatINR(c.minimum_order_amt_redeem)}</p>
                  <p className="mt-1 text-slate-500">{Number(c.status) === 1 ? `Valid till ${String(c.end_date).slice(0, 10)}` : 'Used / expired'}</p>
                </>
              ) : (
                <button type="button" onClick={() => scratch(c.id)} className="w-full rounded-xl bg-gradient-to-br from-accent-400 to-accent-700 py-8 font-bold text-white">Scratch to reveal</button>
              )}
            </Card>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ProfileTab({ data, onChange }: { data: DashboardData; onChange: () => void }) {
  const { notify, setUser } = useStore();
  const [name, setName] = useState(data.user.name ?? '');
  const [email, setEmail] = useState(data.user.email ?? '');
  const [errors, setErrors] = useState<Record<string, string[]>>({});

  async function submit(e: FormEvent) {
    e.preventDefault();
    setErrors({});
    try {
      const u = await webApi<{ id: number; name: string; email: string; phone: string }>('/account/profile', { method: 'PUT', body: { name, email: email || undefined } });
      setUser(u);
      notify('success', 'Profile updated');
      onChange();
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.errors).length) setErrors(err.errors);
      else notify('error', (err as Error).message);
    }
  }
  return (
    <section className="space-y-6">
      <h1 className="text-h2 font-bold">Profile</h1>
      <Card>
        <form onSubmit={submit} noValidate className="grid max-w-lg gap-4">
          <TextField label="Full name" name="name" value={name} onChange={(e) => setName(e.target.value)} error={errors.name?.[0]} />
          <TextField label="Email" name="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email?.[0]} />
          <TextField label="Mobile number" name="phone" value={`+91 ${data.user.phone ?? ''}`} disabled />
          <div><Button type="submit" variant="primary">Save changes</Button></div>
        </form>
      </Card>
      <p className="text-small text-slate-600">Want to close your account? <Link href="/userdeleteview" className="font-semibold text-red-600 underline">Delete account</Link></p>
    </section>
  );
}
