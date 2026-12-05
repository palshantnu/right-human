import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { modApi, publicAsset } from '../api/admin';
import { Donut, SalesChart, inr } from '../components/charts/Charts';
import { OrderStatusBadge } from '../components/ui/Badge';
import { Loader } from '../components/ui/Loader';
import { useAuth } from '../context/AuthContext';

const RANGES = [
  ['today', 'Today'],
  ['week', 'This Week'],
  ['month', 'This Month'],
  ['year', 'This Year'],
];
const STATUS_COLORS = { 0: '#f59e0b', 1: '#3b82f6', 2: '#8b5cf6', 3: '#06b6d4', 4: '#ef4444', 5: '#22c55e' };
const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const label = (unit) => (l) => (unit === 'month' ? MONTH[Number(l.slice(5, 7)) - 1] : `${Number(l.slice(8, 10))} ${MONTH[Number(l.slice(5, 7)) - 1]}`);

function Icon({ d, className = 'h-6 w-6' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}
const I = {
  users: 'M17 20v-2a4 4 0 00-4-4H7a4 4 0 00-4 4v2M10 10a4 4 0 100-8 4 4 0 000 8zM21 20v-2a4 4 0 00-3-3.9M16 2.1a4 4 0 010 7.8',
  staff: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0',
  box: 'M21 8l-9-5-9 5 9 5 9-5zM3 8v8l9 5 9-5V8M12 13v8',
  cart: 'M3 3h2l2.4 12.2a2 2 0 002 1.8h8.2a2 2 0 002-1.6L21 8H6M9 21a1 1 0 100-2 1 1 0 000 2zM18 21a1 1 0 100-2 1 1 0 000 2z',
  rupee: 'M6 3h12M6 8h12M14 21L6 13h3a5 5 0 000-10',
  ticket: 'M3 8a2 2 0 002-2h14a2 2 0 002 2v2a2 2 0 000 4v2a2 2 0 00-2 2H5a2 2 0 00-2-2v-2a2 2 0 000-4z',
  plus: 'M12 5v14M5 12h14',
  pos: 'M4 4h16v10H4zM8 20h8M12 14v6',
  bell: 'M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 01-3.4 0',
  star: 'M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z',
  pen: 'M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z',
  chart: 'M4 20V10M10 20V4M16 20v-6M22 20H2',
  download: 'M12 3v12M7 10l5 5 5-5M5 21h14',
  trophy: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 01-10 0zM17 5h3v2a4 4 0 01-4 4M7 5H4v2a4 4 0 004 4',
};

function Change({ value }) {
  if (value === undefined || value === null) return null;
  const up = value >= 0;
  return (
    <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-white/25 px-2 py-0.5 text-xs font-semibold text-white">
      {up ? '↑' : '↓'} {Math.abs(value)}%
    </span>
  );
}

function Kpi({ title, value, sub, change, icon, gradient, to }) {
  const body = (
    <div className={`relative h-full overflow-hidden rounded-2xl p-5 text-white shadow-sm ${gradient}`}>
      <div className="flex items-start gap-3">
        <span className="rounded-xl bg-white/20 p-2">
          <Icon d={icon} />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-medium text-white/85">{title}</p>
          <p className="mt-1 truncate text-2xl font-bold tracking-tight">{value}</p>
          {sub ? <p className="text-xs text-white/80">{sub}</p> : null}
        </div>
      </div>
      <Change value={change} />
    </div>
  );
  return to ? (
    <Link to={to} className="block transition hover:-translate-y-0.5 hover:shadow-md">
      {body}
    </Link>
  ) : (
    body
  );
}

function Card({ title, icon, action, children, className = '' }) {
  return (
    <section className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-sm ${className}`}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
          {icon ? (
            <span className="text-brand-600">
              <Icon d={icon} className="h-5 w-5" />
            </span>
          ) : null}
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function csv(name, header, rows) {
  const cell = (v) => {
    const s = v == null ? '' : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const text = [header.join(','), ...rows.map((r) => r.map(cell).join(','))].join('\n');
  const url = URL.createObjectURL(new Blob([`﻿${text}`], { type: 'text/csv' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export default function Dashboard() {
  const { session, can, isType } = useAuth();
  const [range, setRange] = useState('month');
  const [custom, setCustom] = useState({ from: '', to: '' });
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const isStaff = isType('4');

  useEffect(() => {
    if (range === 'custom' && (!custom.from || !custom.to)) return;
    setLoading(true);
    setError('');
    modApi
      .get('dashboard', range === 'custom' ? { range, ...custom } : { range })
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [range, custom]);

  const periodName = range === 'custom' ? `${custom.from} to ${custom.to}` : RANGES.find((r) => r[0] === range)?.[1].toLowerCase();
  const tickets = useMemo(() => {
    const t = { open: 0, closed: 0 };
    for (const r of data?.tickets ?? []) {
      if (String(r.status).toLowerCase() === 'closed') t.closed += r.count;
      else t.open += r.count;
    }
    return t;
  }, [data]);

  const actions = [
    { label: 'Add Product', to: '/product/new', icon: I.box, color: 'bg-sky-50 text-sky-700', show: can('product') },
    { label: 'New POS Bill', to: '/pos', icon: I.pos, color: 'bg-emerald-50 text-emerald-700', show: can('possale') },
    { label: 'Send Notification', to: '/notification', icon: I.bell, color: 'bg-indigo-50 text-indigo-700', show: can('notification') },
    { label: 'Add Review', to: '/reviews', icon: I.star, color: 'bg-amber-50 text-amber-700', show: can('product') },
    { label: 'Write Blog', to: '/blogs', icon: I.pen, color: 'bg-fuchsia-50 text-fuchsia-700', show: can('websitecontent') },
    { label: 'Support Tickets', to: '/tickets', icon: I.ticket, color: 'bg-rose-50 text-rose-700', show: true },
    { label: 'Commission', to: '/commission/excel', icon: I.chart, color: 'bg-orange-50 text-orange-700', show: true },
  ].filter((a) => a.show);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Welcome, {session?.user?.name ?? 'Admin'} 👋</h1>
          <p className="mt-1 text-sm text-slate-600">
            {isStaff ? 'Your sales and orders' : 'Your business overview'} for {periodName}.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm" role="group" aria-label="Period">
            {[...RANGES, ['custom', 'Custom']].map(([k, l]) => (
              <button
                key={k}
                type="button"
                onClick={() => setRange(k)}
                aria-pressed={range === k}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium ${range === k ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
              >
                {l}
              </button>
            ))}
          </div>
          {range === 'custom' ? (
            <div className="flex items-center gap-2 text-sm">
              <label className="sr-only" htmlFor="dash-from">
                From
              </label>
              <input id="dash-from" type="date" value={custom.from} onChange={(e) => setCustom((c) => ({ ...c, from: e.target.value }))} className="rounded-lg border border-slate-300 px-2 py-1.5" />
              <span className="text-slate-400">to</span>
              <label className="sr-only" htmlFor="dash-to">
                To
              </label>
              <input id="dash-to" type="date" value={custom.to} onChange={(e) => setCustom((c) => ({ ...c, to: e.target.value }))} className="rounded-lg border border-slate-300 px-2 py-1.5" />
            </div>
          ) : null}
        </div>
      </div>

      {error ? <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700">{error}</p> : null}
      {range === 'custom' && (!custom.from || !custom.to) ? <p className="text-sm text-slate-500">Choose a start and end date.</p> : null}
      {loading && !data ? <Loader /> : null}

      {data ? (
        <div className={`space-y-6 transition-opacity ${loading ? 'opacity-60' : ''}`}>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
            {!isStaff ? (
              <Kpi title="Total Customers" value={data.cards.customers.value.toLocaleString('en-IN')} sub={`${data.cards.customers.new.toLocaleString('en-IN')} new`} change={data.cards.customers.change} icon={I.users} gradient="bg-gradient-to-br from-blue-500 to-blue-700" to={can('customer') ? '/customers' : undefined} />
            ) : null}
            {!isStaff ? (
              <Kpi title="Total Staff" value={data.cards.staff.value} sub={`${data.cards.staff.managers} manager${data.cards.staff.managers === 1 ? '' : 's'}`} icon={I.staff} gradient="bg-gradient-to-br from-violet-500 to-purple-700" to={can('employee') ? '/employee' : undefined} />
            ) : null}
            {!isStaff ? <Kpi title="Total Products" value={data.cards.products.value} icon={I.box} gradient="bg-gradient-to-br from-emerald-500 to-green-700" to={can('product') ? '/product' : undefined} /> : null}
            <Kpi title={isStaff ? 'My Orders' : 'Orders'} value={data.cards.orders.value.toLocaleString('en-IN')} sub={periodName} change={data.cards.orders.change} icon={I.cart} gradient="bg-gradient-to-br from-orange-400 to-orange-600" to={can('order') ? '/orders' : undefined} />
            <Kpi title={isStaff ? 'My Sales' : 'Revenue'} value={inr(data.cards.revenue.value)} sub={periodName} change={data.cards.revenue.change} icon={I.rupee} gradient="bg-gradient-to-br from-cyan-500 to-sky-700" />
            <Kpi title="Open Tickets" value={data.cards.openTickets.value} sub="not closed yet" icon={I.ticket} gradient="bg-gradient-to-br from-rose-500 to-red-600" to="/tickets" />
          </div>

          <div className="grid gap-6 xl:grid-cols-3">
            <Card
              title="Sales Overview"
              icon={I.chart}
              className="xl:col-span-2"
              action={
                <div className="flex items-center gap-4 text-xs text-slate-600">
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-blue-600" /> Sales (₹)
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-violet-500" /> Orders
                  </span>
                </div>
              }
            >
              <SalesChart points={data.series.points} formatLabel={label(data.series.unit)} />
            </Card>
            <Card title="Order Status" icon={I.cart}>
              <div className="flex flex-col items-center gap-4 sm:flex-row xl:flex-col 2xl:flex-row">
                <Donut centerLabel="Orders" segments={data.orderStatus.map((s) => ({ label: s.label, value: s.count, color: STATUS_COLORS[s.status] }))} />
                <ul className="w-full space-y-2 text-sm">
                  {data.orderStatus.map((s) => {
                    const total = data.orderStatus.reduce((a, b) => a + b.count, 0) || 1;
                    return (
                      <li key={s.status} className="flex items-center justify-between gap-3">
                        <span className="flex items-center gap-2 text-slate-700">
                          <span className="h-2.5 w-2.5 rounded-full" style={{ background: STATUS_COLORS[s.status] }} />
                          {s.label}
                        </span>
                        <span className="font-medium text-slate-900">
                          {s.count} <span className="text-xs font-normal text-slate-500">({Math.round((s.count / total) * 1000) / 10}%)</span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </Card>
          </div>

          {actions.length ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
              {actions.map((a) => (
                <Link key={a.label} to={a.to} className={`flex flex-col items-center gap-2 rounded-2xl p-4 text-center text-sm font-semibold transition hover:-translate-y-0.5 hover:shadow ${a.color}`}>
                  <Icon d={a.icon} className="h-7 w-7" />
                  {a.label}
                </Link>
              ))}
            </div>
          ) : null}

          <Card
            title={isStaff ? 'My Sales' : 'Staff Sales'}
            icon={I.staff}
            action={
              data.staffSales.length ? (
                <button
                  type="button"
                  className="text-sm font-medium text-brand-600 hover:underline"
                  onClick={() =>
                    csv(
                      'staff-sales.csv',
                      ['Staff', 'Role', 'Orders', 'Sales', 'Advance collected', 'Online orders', 'POS bills', 'Commission'],
                      data.staffSales.map((s) => [s.name, s.role, s.orders, s.sales, s.collected, s.online, s.pos, s.commission]),
                    )
                  }
                >
                  Download
                </button>
              ) : null
            }
          >
            {data.staffSales.length ? (
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                      <th className="py-2 pr-3">#</th>
                      <th className="py-2 pr-3">Staff</th>
                      <th className="py-2 pr-3 text-right">Orders</th>
                      <th className="py-2 pr-3 text-right">Sales</th>
                      <th className="py-2 pr-3 text-right">Advance collected</th>
                      <th className="py-2 pr-3 text-right">Online / POS</th>
                      <th className="py-2 pr-3 text-right">Commission</th>
                      <th className="py-2 pr-3">Share of sales</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(() => {
                      const top = Math.max(...data.staffSales.map((s) => s.sales), 1);
                      return data.staffSales.map((s, i) => (
                        <tr key={s.id}>
                          <td className="py-2.5 pr-3 text-slate-500">{i + 1}</td>
                          <td className="py-2.5 pr-3">
                            <div className="font-medium text-slate-900">{s.name}</div>
                            <div className="text-xs text-slate-500">{s.role}</div>
                          </td>
                          <td className="py-2.5 pr-3 text-right">{s.orders}</td>
                          <td className="py-2.5 pr-3 text-right font-semibold text-slate-900">{inr(s.sales)}</td>
                          <td className="py-2.5 pr-3 text-right">{inr(s.collected)}</td>
                          <td className="py-2.5 pr-3 text-right">
                            {s.online} / {s.pos}
                          </td>
                          <td className="py-2.5 pr-3 text-right">
                            {inr(s.commission)}
                            {s.commissionUnpaid ? <div className="text-xs text-red-600">{s.commissionUnpaid} unpaid</div> : null}
                          </td>
                          <td className="w-40 py-2.5 pr-3">
                            <div className="h-2 rounded-full bg-slate-100">
                              <div className="h-2 rounded-full bg-brand-500" style={{ width: `${Math.max(3, (s.sales / top) * 100)}%` }} />
                            </div>
                          </td>
                        </tr>
                      ));
                    })()}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-sm text-slate-500">No staff sales in this period. Orders count here when a staff member is set on the order (POS bill, staff link or "Assign staff").</p>
            )}
          </Card>

          <div className="grid gap-6 xl:grid-cols-3">
            <Card title="Top Selling Products" icon={I.trophy}>
              {data.topProducts.length ? (
                <ol className="space-y-3">
                  {data.topProducts.map((p, i) => (
                    <li key={p.product_id} className="flex items-center gap-3">
                      <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${i === 0 ? 'bg-amber-400 text-white' : i === 1 ? 'bg-slate-300 text-slate-800' : i === 2 ? 'bg-orange-400 text-white' : 'bg-slate-100 text-slate-600'}`}>{i + 1}</span>
                      {p.image ? <img src={publicAsset(`product/images1/${p.image}`)} alt="" className="h-10 w-10 shrink-0 rounded-lg object-cover" loading="lazy" /> : null}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-900" title={p.name}>
                          {p.name}
                        </p>
                        <p className="text-xs text-slate-500">{p.orders} orders</p>
                      </div>
                      <span className="text-sm font-semibold text-slate-900">{inr(p.amount)}</span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-sm text-slate-500">No sales in this period.</p>
              )}
            </Card>

            <Card title="Recent Orders" icon={I.cart} action={<Link to="/orders" className="text-sm font-medium text-brand-600 hover:underline">View all</Link>}>
              <ul className="divide-y divide-slate-100">
                {data.recentOrders.map((o) => (
                  <li key={o.id}>
                    <Link to={`/orders/${o.id}`} className="flex items-center justify-between gap-3 py-2.5 hover:bg-slate-50">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900">
                          #{o.order_number} · {inr(o.grand_total)}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {o.name || o.phone || 'Customer'}
                          {o.staff_name ? ` · by ${o.staff_name}` : ''} · {o.payment_type}
                        </p>
                      </div>
                      <OrderStatusBadge status={o.u_order_status} />
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>

            <Card title="Service Tickets" icon={I.ticket} action={<Link to="/tickets" className="text-sm font-medium text-brand-600 hover:underline">Open</Link>}>
              {[
                ['Open / in progress', tickets.open, 'bg-amber-400'],
                ['Closed', tickets.closed, 'bg-emerald-500'],
              ].map(([l, n, c]) => {
                const total = tickets.open + tickets.closed || 1;
                return (
                  <div key={l} className="mb-4">
                    <div className="mb-1 flex justify-between text-sm">
                      <span className="text-slate-700">{l}</span>
                      <span className="font-semibold text-slate-900">{n}</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-slate-100">
                      <div className={`h-2.5 rounded-full ${c}`} style={{ width: `${(n / total) * 100}%` }} />
                    </div>
                  </div>
                );
              })}
              <h3 className="mt-6 mb-2 text-sm font-semibold text-slate-900">Quick Reports</h3>
              <ul className="space-y-1 text-sm">
                {[
                  ['Sales by day', () => csv('sales.csv', ['Date', 'Orders', 'Sales'], data.series.points.map((p) => [p.label, p.orders, p.revenue]))],
                  ['Top products', () => csv('top-products.csv', ['Product', 'Orders', 'Qty', 'Amount'], data.topProducts.map((p) => [p.name, p.orders, p.qty, p.amount]))],
                  ['Staff performance', () => csv('staff-sales.csv', ['Staff', 'Orders', 'Sales', 'Commission'], data.staffSales.map((s) => [s.name, s.orders, s.sales, s.commission]))],
                ].map(([l, fn]) => (
                  <li key={l}>
                    <button type="button" onClick={fn} className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-slate-700 hover:bg-slate-50">
                      {l}
                      <Icon d={I.download} className="h-4 w-4 text-brand-600" />
                    </button>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </div>
      ) : null}
    </div>
  );
}
