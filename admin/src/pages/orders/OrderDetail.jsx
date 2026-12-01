import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { adminApi, publicAsset } from '../../api/admin';
import { OrderStatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { FormInput } from '../../components/ui/FormInput';
import { Loader } from '../../components/ui/Loader';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../context/ToastContext';
import { rupees } from '../../utils/format';

/** Options exactly as the old "Order" form (backend/order/suborders.blade.php). */
const PAYMENT_OPTIONS = [
  [0, 'Pending'],
  [1, 'Success'],
];
const ORDER_OPTIONS = [
  [0, 'Pending'],
  [1, 'Order place'],
  [2, 'Ready to Shipped'],
  [3, 'Dispatch'],
  [4, 'Declined'],
  [5, 'Delivered'],
];

const selectCls =
  'block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20';

export default function OrderDetail() {
  const { id } = useParams();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ payment_status: 0, order_status: 0 });
  const [saving, setSaving] = useState(false);
  const [tracking, setTracking] = useState(null);

  const load = useCallback(
    () =>
      adminApi
        .order(id)
        .then((d) => {
          setData(d);
          setForm({ payment_status: d.order.payment_status ?? 0, order_status: d.order.u_order_status ?? 0 });
        })
        .catch((err) => setError(err.message)),
    [id],
  );
  useEffect(() => {
    load();
  }, [load]);

  async function process(e) {
    e.preventDefault();
    setSaving(true);
    try {
      toast.success(await adminApi.processOrder(id, { ...form, track_link: data.order.track_link }));
      await load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (error) return <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700">{error}</p>;
  if (!data) return <Loader />;

  const { order, website, billing, shipping, lines, screen_totals: t } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to="/orders" className="text-sm text-slate-500 hover:text-slate-800">
            ← Orders
          </Link>
          <h1 className="mt-1 flex items-center gap-3 text-2xl font-bold text-slate-900">
            Order #{order.order_number} <OrderStatusBadge status={order.u_order_status} />
          </h1>
        </div>
        <a
          href={`/orders/${order.id}/invoice`}
          target="_blank"
          rel="noopener"
          className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Print invoice
        </a>
      </div>

      <form onSubmit={process} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">Update order</h2>
        <p className="mt-1 text-xs text-slate-500">Saving sends the customer an app notification and an SMS, like before.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <div>
            <label htmlFor="payment_status" className="mb-1 block text-sm font-medium text-slate-700">
              Payment Status
            </label>
            <select id="payment_status" className={selectCls} value={form.payment_status} onChange={(e) => setForm({ ...form, payment_status: Number(e.target.value) })}>
              {PAYMENT_OPTIONS.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="order_status" className="mb-1 block text-sm font-medium text-slate-700">
              Order Status
            </label>
            <select id="order_status" className={selectCls} value={form.order_status} onChange={(e) => setForm({ ...form, order_status: Number(e.target.value) })}>
              {ORDER_OPTIONS.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </div>
          <Button type="submit" loading={saving}>
            Submit
          </Button>
        </div>
      </form>

      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 p-5">
          <div className="flex items-center gap-3">
            {website?.logo ? <img src={publicAsset(`images/website/${website.logo}`)} alt="" className="h-12 w-auto" /> : null}
            <span className="text-lg font-semibold text-slate-900">{website?.site_name}</span>
          </div>
          <dl className="text-sm text-slate-600">
            <div>
              <dt className="inline font-semibold text-slate-800">Invoice #</dt> <dd className="inline">{data.invoice_number ?? '—'}</dd>
            </div>
            <div>
              <dt className="inline font-semibold text-slate-800">Order Date:</dt> <dd className="inline">{order.created_at}</dd>
            </div>
            <div>
              <dt className="inline font-semibold text-slate-800">Order ID:</dt> <dd className="inline">{order.order_number}</dd>
            </div>
          </dl>
        </div>

        <div className="grid gap-6 p-5 sm:grid-cols-3">
          <AddressBlock title="From">
            <strong>{website?.site_name}</strong>
            <br />
            {website?.address}
            <br />
            Phone: {website?.phone}
            <br />
            Email: {website?.email}
          </AddressBlock>
          <AddressBlock title="Billing Address">
            <strong>{billing.name}</strong>
            <br />
            City: {billing.city},
            <br />
            {[billing.state, billing.country, billing.pincode].filter(Boolean).join(', ')}
            <br />
            Phone: {billing.phone}
            <br />
            Email: {billing.email}
          </AddressBlock>
          <AddressBlock title="Shipping Address">
            <strong>{shipping.name}</strong>
            <br />
            City: {[shipping.area, shipping.city].filter(Boolean).join(', ')},
            <br />
            {shipping.address ? (
              <>
                Address: {shipping.address}
                <br />
              </>
            ) : null}
            {[shipping.state, shipping.country, shipping.pincode].filter(Boolean).join(', ')}
            <br />
            Phone: {shipping.phone}
            <br />
            Email: {shipping.email}
          </AddressBlock>
        </div>

        <div className="overflow-x-auto border-t border-slate-200">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Qty</th>
                <th className="px-4 py-3">Track Show</th>
                <th className="px-4 py-3">Track Number</th>
                <th className="px-4 py-3">Track Link</th>
                <th className="px-4 py-3 text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {lines.map((line, i) => (
                <tr key={line.id}>
                  <td className="px-4 py-3">{i + 1}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {line.product_img ? (
                        <img src={publicAsset(`product/images1/${line.product_img}`)} alt="" className="h-10 w-10 rounded object-cover" loading="lazy" />
                      ) : null}
                      <div>
                        <div className="font-medium text-slate-900">{line.product_name}</div>
                        <div className="text-xs text-slate-500">{line.variant_name}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">{rupees(line.unit_price)}</td>
                  <td className="px-4 py-3">{line.quantity}</td>
                  <td className="max-w-48 truncate px-4 py-3">
                    {line.tracking_id ? (
                      <a href={line.tracking_id} target="_blank" rel="noopener noreferrer" className="text-brand-600 hover:underline">
                        {line.tracking_id}
                      </a>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="px-4 py-3">{line.tracknumber ?? '—'}</td>
                  <td className="px-4 py-3">
                    <Button size="sm" variant="secondary" onClick={() => setTracking(line)}>
                      Open
                    </Button>
                  </td>
                  <td className="px-4 py-3 text-right">{rupees(line.line_total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid gap-6 border-t border-slate-200 p-5 md:grid-cols-2">
          <div>
            <p className="text-sm font-semibold text-slate-800">Payment Methods:</p>
            <p className="mt-1 text-sm text-slate-600">{order.payment_type}</p>
          </div>
          <Totals order={order} t={t} taxPercent={data.tax_percent} gstPercent={data.gst_percent} />
        </div>
      </section>

      <TrackModal line={tracking} onClose={() => setTracking(null)} onSaved={load} />
    </div>
  );
}

function AddressBlock({ title, children }) {
  return (
    <div>
      <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</p>
      <address className="text-sm not-italic leading-6 text-slate-700">{children}</address>
    </div>
  );
}

/** Same rows per payment type as the old order page / invoice. */
export function Totals({ order, t, taxPercent, gstPercent }) {
  const rows = [['Subtotal:', rupees(t.subtotal)]];
  if (order.payment_type === 'Online Payment') {
    rows.push(
      ['Partial Amount:', rupees(t.advance_amount)],
      ['Remaning Amount:', rupees(t.remaining_amount)],
      [`Tax (${taxPercent ?? ''}%)`, rupees(t.tax)],
      [`Gst (${gstPercent ?? ''}%)`, rupees(t.gst_amount)],
      ['Shipping:', rupees(t.shipping)],
    );
  }
  if (order.payment_type === 'Cash On Delivery') rows.push(['Partial amount', rupees(order.partial_amount)]);
  if (order.payment_type === 'POS') {
    rows.push(
      [`Gst (${gstPercent ?? ''}%)`, rupees(t.gst_amount)],
      ['Total amount', rupees(t.pos_total)],
      ['Partial amount', rupees(order.partial_amount)],
      [`Tax (${taxPercent ?? ''}%)`, rupees(t.tax)],
      ['Shipping:', rupees(t.shipping)],
    );
  }
  if (t.coupon_code) rows.push([`Coupan(${t.coupon_code})`, `-${order.currency ?? ''}${t.coupon_amount}`]);
  return (
    <table className="w-full text-sm">
      <tbody className="divide-y divide-slate-100">
        {rows.map(([label, value]) => (
          <tr key={label}>
            <th className="py-2 text-left font-medium text-slate-600">{label}</th>
            <td className="py-2 text-right text-slate-900">{value}</td>
          </tr>
        ))}
        <tr className="border-t-2 border-slate-200">
          <th className="py-2.5 text-left font-semibold text-slate-900">Total Due:</th>
          <td className="py-2.5 text-right text-base font-semibold text-slate-900">{rupees(t.total_due)}</td>
        </tr>
      </tbody>
    </table>
  );
}

function TrackModal({ line, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState({ tracklink: '', tracknumber: '' });
  const [busy, setBusy] = useState(false);
  useEffect(() => setForm({ tracklink: line?.tracking_id ?? '', tracknumber: line?.tracknumber ?? '' }), [line]);

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    try {
      toast.success(await adminApi.updateTrack(line.id, form));
      onClose();
      onSaved();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={Boolean(line)} onClose={onClose} title="Track Link">
      <form onSubmit={save} className="space-y-4">
        <FormInput label="Track Link" placeholder="Track Link" value={form.tracklink} onChange={(e) => setForm({ ...form, tracklink: e.target.value })} />
        <FormInput label="Track Number" placeholder="Track Number" value={form.tracknumber} onChange={(e) => setForm({ ...form, tracknumber: e.target.value })} />
        <div className="flex justify-end">
          <Button type="submit" loading={busy}>
            Save
          </Button>
        </div>
      </form>
    </Modal>
  );
}
