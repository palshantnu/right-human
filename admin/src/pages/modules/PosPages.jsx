import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { modApi } from '../../api/admin';
import { Field, inputCls } from '../../components/form/Fields';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { PageHeader } from '../../components/ui/PageHeader';
import { Table } from '../../components/ui/Table';
import { useToast } from '../../context/ToastContext';

/** Same maths as the old POS form: MRP includes tax. */
function lineAmounts(mrp, tax, qty) {
  const m = Number(mrp) || 0;
  const t = Number(tax) || 0;
  const q = Number(qty) || 0;
  const base = m / (1 + t / 100);
  return { taxAmount: (m - base) * q, cost: base * q, total: m * q };
}
const money = (n) => `₹${(Math.round(n * 100) / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const newLine = () => ({ key: Math.random().toString(36).slice(2), category: '', product_id: '', product_name: '', quantity: 1, mrp: 0, tax: 0 });

const CUSTOMER = {
  user_phone: '',
  user_name: '',
  user_mail: '',
  customer_address: '',
  user_city: '',
  user_pincode: '',
  shipping_phone: '',
  shipping_name: '',
  shipping_email: '',
  shipping_address: '',
  shipping_city: '',
  shipping_pincode: '',
};

/** Pos Sale → Pos Sale (ProductController::pos / pos_store / getUserDetails) */
export function PosSale() {
  const toast = useToast();
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [banks, setBanks] = useState([]);
  const [customer, setCustomer] = useState(CUSTOMER);
  const [sameAsBilling, setSameAsBilling] = useState(true);
  const [payment, setPayment] = useState({ payment_mode: 'cash', bank: '', upi: '', utrnumber: '' });
  const [listed, setListed] = useState('list');
  const [lines, setLines] = useState([newLine()]);
  const [advance, setAdvance] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [lookup, setLookup] = useState('');
  const [done, setDone] = useState(null);

  useEffect(() => {
    Promise.all([modApi.get('options/categories'), modApi.get('options/products'), modApi.list('banks')])
      .then(([c, p, b]) => {
        setCategories(c);
        setProducts(p);
        setBanks(b);
      })
      .catch((err) => toast.error(err.message));
  }, [toast]);

  // getUserDetails: fill the customer from a saved address when a 10-digit phone is typed
  useEffect(() => {
    const phone = customer.user_phone.trim();
    if (!/^\d{10}$/.test(phone) || phone === lookup) return;
    setLookup(phone);
    modApi.get('pos/customer', { phone }).then((a) => {
      if (!a) return;
      setCustomer((c) => ({
        ...c,
        user_name: a.name ?? c.user_name,
        user_mail: a.email ?? c.user_mail,
        customer_address: a.address ?? c.customer_address,
        user_city: a.city ?? c.user_city,
        user_pincode: a.pincode ? String(a.pincode) : c.user_pincode,
      }));
    }).catch(() => {});
  }, [customer.user_phone, lookup]);

  const computed = lines.map((l) => ({ ...l, ...lineAmounts(l.mrp, l.tax, l.quantity) }));
  const grandTotal = computed.reduce((s, l) => s + l.total, 0);
  const setLine = (key, patch) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  const productsFor = (cat) => products.filter((p) => String(p.cat_id) === String(cat));
  const setC = (k, v) => setCustomer((c) => ({ ...c, [k]: v }));

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    const shipping = sameAsBilling
      ? {
          shipping_phone: customer.user_phone,
          shipping_name: customer.user_name,
          shipping_email: customer.user_mail,
          shipping_address: customer.customer_address,
          shipping_city: customer.user_city,
          shipping_pincode: customer.user_pincode,
        }
      : {};
    try {
      const res = await modApi.post('pos/orders', {
        ...customer,
        ...shipping,
        ...payment,
        list_unlist: listed,
        advance_amount: advance || 0,
        items: lines.map(({ category, product_id, product_name, quantity, mrp, tax }) => ({ category, product_id, product_name, quantity, mrp, tax })),
      });
      toast.success(res.message);
      setDone(res.data?.id ?? null);
      setCustomer(CUSTOMER);
      setLines([newLine()]);
      setAdvance('');
      setPayment({ payment_mode: 'cash', bank: '', upi: '', utrnumber: '' });
      setLookup('');
    } catch (err) {
      setErrors(err.errors ?? {});
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  const bankOpts = banks.filter((b) => b.paymentmode === 'bank').map((b) => [b.id, `${b.bankname ?? ''} · ${b.account_number ?? ''}`]);
  const upiOpts = banks.filter((b) => b.paymentmode === 'upi').map((b) => [b.id, `${b.upi_id ?? ''} (${b.upiname ?? ''})`]);
  const f = (field, value, onChange) => <Field field={field} value={value} onChange={onChange} error={errors[field.name]?.[0]} />;

  return (
    <div className="max-w-6xl">
      <PageHeader title="Pos Sale" subtitle="Add POS bill" />
      {done ? (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Order saved.
          <Link to={`/orders/${done}`} className="font-medium underline">
            View order
          </Link>
          <a href={`/orders/${done}/invoice`} target="_blank" rel="noopener" className="font-medium underline">
            Print invoice
          </a>
        </div>
      ) : null}
      <form onSubmit={submit} className="space-y-6">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-base font-semibold text-slate-900">Customer</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {f({ name: 'user_phone', label: 'Phone', required: true, type: 'tel', hint: 'Saved customers fill in automatically' }, customer.user_phone, setC)}
            {f({ name: 'user_name', label: 'Full Name', required: true }, customer.user_name, setC)}
            {f({ name: 'user_mail', label: 'Email', type: 'email' }, customer.user_mail, setC)}
            {f({ name: 'customer_address', label: 'Address' }, customer.customer_address, setC)}
            {f({ name: 'user_city', label: 'City' }, customer.user_city, setC)}
            {f({ name: 'user_pincode', label: 'Pincode' }, customer.user_pincode, setC)}
          </div>
          <label className="mt-4 inline-flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-brand-600" checked={sameAsBilling} onChange={(e) => setSameAsBilling(e.target.checked)} />
            Shipping same as billing address
          </label>
          {!sameAsBilling ? (
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              {f({ name: 'shipping_phone', label: 'Shipping Phone' }, customer.shipping_phone, setC)}
              {f({ name: 'shipping_name', label: 'Shipping Name' }, customer.shipping_name, setC)}
              {f({ name: 'shipping_email', label: 'Shipping Email', type: 'email' }, customer.shipping_email, setC)}
              {f({ name: 'shipping_address', label: 'Shipping Address' }, customer.shipping_address, setC)}
              {f({ name: 'shipping_city', label: 'Shipping City' }, customer.shipping_city, setC)}
              {f({ name: 'shipping_pincode', label: 'Shipping Pincode' }, customer.shipping_pincode, setC)}
            </div>
          ) : null}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-base font-semibold text-slate-900">Payment</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {f({ name: 'payment_mode', label: 'Payment Mode', type: 'select', options: [['cash', 'Cash'], ['bank', 'Bank Transfer'], ['upi', 'UPI']], placeholder: 'Select payment mode' }, payment.payment_mode, (k, v) => setPayment((p) => ({ ...p, [k]: v })))}
            {payment.payment_mode === 'bank' ? f({ name: 'bank', label: 'Bank', type: 'select', options: bankOpts, placeholder: 'Select Bank' }, payment.bank, (k, v) => setPayment((p) => ({ ...p, [k]: v }))) : null}
            {payment.payment_mode === 'upi' ? f({ name: 'upi', label: 'UPI', type: 'select', options: upiOpts, placeholder: 'Select UPI' }, payment.upi, (k, v) => setPayment((p) => ({ ...p, [k]: v }))) : null}
            {payment.payment_mode !== 'cash' ? f({ name: 'utrnumber', label: 'UTR No.' }, payment.utrnumber, (k, v) => setPayment((p) => ({ ...p, [k]: v }))) : null}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-slate-900">Products</h2>
            <div className="flex rounded-lg border border-slate-200 p-0.5 text-sm" role="tablist" aria-label="List or unlisted products">
              {[
                ['list', 'Listed products'],
                ['unlist', 'Unlisted (type in)'],
              ].map(([v, l]) => (
                <button
                  key={v}
                  type="button"
                  role="tab"
                  aria-selected={listed === v}
                  onClick={() => {
                    setListed(v);
                    setLines([newLine()]);
                  }}
                  className={`rounded-md px-3 py-1.5 ${listed === v ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>
          {errors.items ? <p className="mb-3 text-sm text-red-600">{errors.items[0]}</p> : null}
          <div className="space-y-3">
            {computed.map((l, i) => (
              <div key={l.key} className="grid gap-3 rounded-lg border border-slate-200 p-3 md:grid-cols-12 md:items-end">
                <div className="md:col-span-3">
                  <label className="mb-1 block text-xs font-medium text-slate-600">Category</label>
                  {listed === 'list' ? (
                    <select aria-label={`Category ${i + 1}`} className={inputCls} value={l.category} onChange={(e) => setLine(l.key, { category: e.target.value, product_id: '', mrp: 0 })}>
                      <option value="">Select Category</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.section_name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input aria-label={`Category ${i + 1}`} className={inputCls} value={l.category} onChange={(e) => setLine(l.key, { category: e.target.value })} />
                  )}
                </div>
                <div className="md:col-span-3">
                  <label className="mb-1 block text-xs font-medium text-slate-600">Product Name</label>
                  {listed === 'list' ? (
                    <select
                      aria-label={`Product ${i + 1}`}
                      className={inputCls}
                      value={l.product_id}
                      onChange={(e) => {
                        const p = products.find((x) => String(x.id) === e.target.value);
                        setLine(l.key, { product_id: e.target.value, mrp: p ? Number(p.unit_price) : 0 });
                      }}
                    >
                      <option value="">Select Product</option>
                      {productsFor(l.category).map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} {p.stock != null ? `(stock ${p.stock})` : ''}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input aria-label={`Product ${i + 1}`} className={inputCls} value={l.product_name} onChange={(e) => setLine(l.key, { product_name: e.target.value })} />
                  )}
                </div>
                <NumberCell label="QTY" value={l.quantity} onChange={(v) => setLine(l.key, { quantity: v })} />
                <NumberCell label="MRP (incl. tax)" value={l.mrp} onChange={(v) => setLine(l.key, { mrp: v })} wide />
                <NumberCell label="Tax %" value={l.tax} onChange={(v) => setLine(l.key, { tax: v })} />
                <div className="text-xs text-slate-600 md:col-span-2">
                  <div>Tax: {money(l.taxAmount)}</div>
                  <div>Cost excl. tax: {money(l.cost)}</div>
                  <div className="font-semibold text-slate-900">Total: {money(l.total)}</div>
                </div>
                <div className="flex justify-end md:col-span-12">
                  {lines.length > 1 ? (
                    <Button size="sm" variant="ghost" onClick={() => setLines((ls) => ls.filter((x) => x.key !== l.key))}>
                      Remove
                    </Button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
          <Button size="sm" variant="secondary" className="mt-3" onClick={() => setLines((ls) => [...ls, newLine()])}>
            + Add more
          </Button>
          <div className="mt-6 flex flex-wrap items-end justify-between gap-4 border-t border-slate-200 pt-4">
            <div className="w-56">{f({ name: 'advance_amount', label: 'Advance amount', type: 'number' }, advance, (_k, v) => setAdvance(v))}</div>
            <div className="text-right">
              <p className="text-sm text-slate-500">Grand Total</p>
              <p className="text-2xl font-semibold text-slate-900">{money(grandTotal)}</p>
              {advance ? <p className="text-sm text-slate-500">Remaining {money(grandTotal - Number(advance || 0))}</p> : null}
            </div>
          </div>
        </section>
        <div className="flex justify-end">
          <Button type="submit" loading={busy} size="lg">
            Save bill
          </Button>
        </div>
      </form>
    </div>
  );
}

function NumberCell({ label, value, onChange, wide }) {
  return (
    <div className={wide ? 'md:col-span-2' : 'md:col-span-1'}>
      <label className="mb-1 block text-xs font-medium text-slate-600">{label}</label>
      <input aria-label={label} type="number" min="0" step="any" className={inputCls} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

/** Pos Sale → Stock Add (stockadd / Stockupdate / stockview) */
export function StockAdd() {
  const toast = useToast();
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState({ category: '', product_id: '', quantity: 1 });
  const [busy, setBusy] = useState(false);
  const load = () => modApi.get('options/products').then(setProducts).catch(() => {});
  useEffect(() => {
    modApi.get('options/categories').then(setCategories).catch((err) => toast.error(err.message));
    load();
  }, [toast]);
  const list = products.filter((p) => String(p.cat_id) === String(form.category));
  const current = products.find((p) => String(p.id) === String(form.product_id));
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      toast.success((await modApi.post('stock', { product_id: form.product_id, quantity: form.quantity })).message);
      await load();
      setForm((f) => ({ ...f, quantity: 1 }));
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v, ...(k === 'category' ? { product_id: '' } : {}) }));
  return (
    <div className="max-w-2xl">
      <PageHeader title="Stock Add" subtitle="Add stock to a product." />
      <form onSubmit={submit} className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <Field field={{ name: 'category', label: 'Category', type: 'select', required: true, options: categories.map((c) => [c.id, c.section_name]) }} value={form.category} onChange={set} />
        <Field field={{ name: 'product_id', label: 'Product Name', type: 'select', required: true, options: list.map((p) => [p.id, p.name]), placeholder: 'Select Product' }} value={form.product_id} onChange={set} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field field={{ name: 'stock', label: 'Current Stock', readOnly: true }} value={current?.stock ?? 0} onChange={() => {}} />
          <Field field={{ name: 'quantity', label: 'QTY to add', type: 'number', step: 1, required: true }} value={form.quantity} onChange={set} />
        </div>
        <div className="flex justify-end">
          <Button type="submit" loading={busy} disabled={!form.product_id}>
            Add Stock
          </Button>
        </div>
      </form>
    </div>
  );
}

const ALERT = {
  low_variant_stock: ['Low stock', 'red'],
  high_selling_product: ['Selling fast', 'green'],
  low_selling_product: ['Selling slowly', 'amber'],
};

/** Pos Sale → Stock Alert List */
export function StockAlerts() {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [type, setType] = useState('');
  useEffect(() => {
    modApi
      .get('stock-alerts')
      .then(setRows)
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [toast]);
  const shown = useMemo(() => (type ? rows.filter((r) => r.alert_type === type) : rows), [rows, type]);
  return (
    <div>
      <PageHeader title="Stock Alert List" subtitle={`${shown.length} alerts`} />
      <div className="mb-4 w-60">
        <Field field={{ name: 'type', label: 'Type', type: 'select', options: Object.entries(ALERT).map(([k, [l]]) => [k, l]), placeholder: 'All alerts' }} value={type} onChange={(_k, v) => setType(v)} />
      </div>
      <Table
        loading={loading}
        rows={shown}
        columns={[
          { key: '_n', header: '#', render: (r) => shown.indexOf(r) + 1, className: 'w-12' },
          { key: 'product_name', header: 'Product', render: (r) => <span className="block max-w-sm truncate">{r.product_name}</span> },
          { key: 'alert_type', header: 'Alert', render: (r) => <Badge tone={ALERT[r.alert_type]?.[1] ?? 'slate'}>{ALERT[r.alert_type]?.[0] ?? r.alert_type}</Badge> },
          { key: 'message', header: 'Message', render: (r) => <span className="block max-w-md truncate" title={r.message}>{r.message}</span> },
          { key: 'created_at', header: 'Date' },
        ]}
      />
    </div>
  );
}
