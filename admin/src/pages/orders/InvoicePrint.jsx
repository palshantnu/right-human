import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { adminApi, publicAsset } from '../../api/admin';
import { Loader } from '../../components/ui/Loader';
import { rupees } from '../../utils/format';
import { Totals } from './OrderDetail';

/** Old /orders/invoice/print/{id} (invoice_print.blade.php): opens the print dialog once loaded. */
export default function InvoicePrint() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    adminApi
      .order(id)
      .then((d) => {
        setData(d);
        document.title = `${d.website?.site_name ?? 'Invoice'} | Invoice Print`;
      })
      .catch((err) => setError(err.message));
  }, [id]);

  useEffect(() => {
    if (!data) return undefined;
    const timer = setTimeout(() => window.print(), 600);
    return () => clearTimeout(timer);
  }, [data]);

  if (error) return <p className="m-8 rounded-lg bg-red-50 p-4 text-sm text-red-700">{error}</p>;
  if (!data) return <Loader fullScreen />;

  const { order, website, billing, shipping, lines, invoice_totals: t } = data;
  return (
    <div className="mx-auto max-w-4xl bg-white p-8 text-sm text-slate-800 print:p-0">
      <div className="no-print mb-6 flex justify-end">
        <button type="button" onClick={() => window.print()} className="rounded-md bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
          Print
        </button>
      </div>
      <header className="flex items-start justify-between border-b border-slate-300 pb-4">
        <div>
          {website?.logo ? <img src={publicAsset(`images/website/${website.logo}`)} alt="" className="h-14 w-auto" /> : null}
          <p className="mt-2 text-lg font-semibold">{website?.site_name}</p>
        </div>
        <div className="text-right leading-6">
          <p>
            <b>Invoice #{order.temp_invoice}</b>
          </p>
          <p>
            <b>Order Date:</b> {order.created_at}
          </p>
          <p>
            <b>Order ID:</b> {order.order_number}
          </p>
        </div>
      </header>

      <section className="grid grid-cols-3 gap-6 py-6 leading-6">
        <div>
          <p className="font-semibold">From</p>
          <strong>{website?.site_name},</strong>
          <br />
          {website?.address}
          <br />
          Phone: {website?.phone}
          <br />
          Email: {website?.email}
        </div>
        <div>
          <p className="font-semibold">Billing Address:</p>
          <strong>{billing.name}</strong>
          <br />
          City: {billing.city},
          <br />
          {[billing.state, billing.country, billing.pincode].filter(Boolean).join(', ')}
          <br />
          Phone: {billing.phone}
          <br />
          Email: {billing.email}
        </div>
        <div>
          <p className="font-semibold">Shipping Address:</p>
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
        </div>
      </section>

      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-y border-slate-300 bg-slate-50">
            <th className="px-3 py-2">#</th>
            <th className="px-3 py-2">Product</th>
            <th className="px-3 py-2">Price</th>
            <th className="px-3 py-2">Qty</th>
            <th className="px-3 py-2 text-right">Subtotal</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((line, i) => (
            <tr key={line.id} className="border-b border-slate-200">
              <td className="px-3 py-2">{i + 1}</td>
              <td className="px-3 py-2">
                {line.product_name}
                <br />
                <small className="text-slate-500">{line.variant_name}</small>
              </td>
              <td className="px-3 py-2">{rupees(line.unit_price)}</td>
              <td className="px-3 py-2">{line.quantity}</td>
              <td className="px-3 py-2 text-right">{rupees(line.line_total)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <section className="mt-6 grid grid-cols-2 gap-6">
        <div>
          <p className="font-semibold">Payment Methods:</p>
          <p>{order.payment_type}</p>
        </div>
        <Totals order={order} t={t} taxPercent={data.tax_percent} gstPercent={data.gst_percent} />
      </section>
    </div>
  );
}
