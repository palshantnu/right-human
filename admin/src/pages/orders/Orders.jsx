import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { adminApi } from '../../api/admin';
import { ActionMenu } from '../../components/ui/ActionMenu';
import { Badge, OrderStatusBadge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { FormInput } from '../../components/ui/FormInput';
import { Modal } from '../../components/ui/Modal';
import { PageHeader } from '../../components/ui/PageHeader';
import { Pagination } from '../../components/ui/Pagination';
import { Table } from '../../components/ui/Table';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { dateTime } from '../../utils/format';

const TITLES = {
  all: 'All Orders',
  online: 'Online Staff Orders',
  offline: 'Offline Staff Orders',
  pos: 'Pos List',
};

/** Old pages: OrderController@index / orderstatuslist / poslist / search_order (all used backend/order/index.blade.php). */
export default function Orders({ scope = 'all' }) {
  const toast = useToast();
  const { isType } = useAuth();
  const canManage = isType('1', '5');
  const [params, setParams] = useSearchParams();
  const page = Number(params.get('page')) || 1;
  const q = params.get('q') ?? '';

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [staff, setStaff] = useState([]);
  const [deleting, setDeleting] = useState(null);
  const [assigning, setAssigning] = useState(null);
  const [commission, setCommission] = useState(null);
  const [bank, setBank] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    adminApi
      .orders({ scope, q: q || undefined, page, per_page: 25 })
      .then(setResult)
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [scope, q, page, toast]);

  useEffect(load, [load]);
  useEffect(() => {
    if (canManage) adminApi.staff().then(setStaff).catch(() => {});
  }, [canManage]);

  const rows = result?.data ?? [];
  const offset = result?.from ? result.from - 1 : 0;

  const columns = [
    { key: 'n', header: '#', render: (row) => offset + rows.indexOf(row) + 1, className: 'w-12' },
    { key: 'order_number', header: 'Order Number', render: (row) => <span className="font-medium text-slate-900">{row.order_number}</span> },
    { key: 'created_at', header: 'Order Date', render: (row) => dateTime(row.created_at) },
    {
      key: 'phone',
      header: 'Phone',
      render: (row) => (
        <div>
          <div>{row.phone ?? '—'}</div>
          <div className="text-xs text-slate-500">{row.name}</div>
        </div>
      ),
    },
    { key: 'total_item', header: 'Items' },
    { key: 'grand_total', header: 'Grand Total', render: (row) => `${row.currency ?? ''}${row.grand_total ?? 0}` },
    { key: 'payment_type', header: 'Payment Type' },
    { key: 'u_order_status', header: 'Order Status', render: (row) => <OrderStatusBadge status={row.u_order_status} /> },
    {
      key: 'status',
      header: 'Commision Status',
      render: (row) => (Number(row.status) === 1 ? <Badge tone="red">Unpaid</Badge> : <Badge tone="green">Paid</Badge>),
    },
    {
      key: 'actions',
      header: 'Action',
      render: (row) => (
        <div className="flex items-center gap-1.5">
          <Link to={`/orders/${row.id}`} className="rounded-md border border-brand-600 px-2.5 py-1 text-xs font-medium text-brand-600 hover:bg-brand-50">
            View
          </Link>
          <ActionMenu
            items={[
              { label: 'Assign Staff', onClick: () => setAssigning(row), hidden: !canManage },
              { label: 'Commission Track', onClick: () => setCommission(row), hidden: !canManage || !row.staff_id },
              { label: 'Bank Details', onClick: () => setBank(row), hidden: !(row.staff_id && row.payment_type === 'POS') },
              { label: 'Delete', onClick: () => setDeleting(row), danger: true, hidden: !canManage },
            ]}
          />
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title={q ? `Search: “${q}”` : TITLES[scope]}
        subtitle={result ? `${result.total.toLocaleString('en-IN')} orders` : undefined}
        actions={
          q ? (
            <Button variant="secondary" size="sm" onClick={() => setParams({})}>
              Clear search
            </Button>
          ) : null
        }
      />
      <Table columns={columns} rows={rows} loading={loading} emptyMessage="No orders found." />
      <div className="mt-4">
        <Pagination
          meta={result}
          onPageChange={(p) =>
            setParams((prev) => {
              const next = new URLSearchParams(prev);
              next.set('page', String(p));
              return next;
            })
          }
        />
      </div>

      <ConfirmDialog
        open={Boolean(deleting)}
        message={`Delete order ${deleting?.order_number ?? ''} and all its items? This cannot be undone.`}
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          try {
            toast.success(await adminApi.deleteOrder(deleting.id));
            load();
          } catch (err) {
            toast.error(err.message);
          }
        }}
      />
      <AssignStaffModal order={assigning} staff={staff} onClose={() => setAssigning(null)} onSaved={load} />
      <CommissionModal order={commission} staff={staff} onClose={() => setCommission(null)} onSaved={load} />
      <BankModal order={bank} onClose={() => setBank(null)} />
    </div>
  );
}

function AssignStaffModal({ order, staff, onClose, onSaved }) {
  const toast = useToast();
  const [staffId, setStaffId] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => setStaffId(order?.staff_id ?? staff[0]?.id ?? ''), [order, staff]);

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    try {
      toast.success(await adminApi.assignStaff(order.id, staffId));
      onClose();
      onSaved();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={Boolean(order)} onClose={onClose} title="Assign Staff">
      <form onSubmit={save} className="space-y-4">
        <div>
          <label htmlFor="assign-staff" className="mb-1 block text-sm font-medium text-slate-700">
            Select Staff
          </label>
          <select
            id="assign-staff"
            required
            value={staffId}
            onChange={(e) => setStaffId(e.target.value)}
            className="block w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
          >
            {staff.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex justify-end">
          <Button type="submit" loading={busy} disabled={!staffId}>
            Update
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function CommissionModal({ order, staff, onClose, onSaved }) {
  const toast = useToast();
  const [amount, setAmount] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setAmount(order?.staffpercent ?? '');
    setErrors({});
  }, [order]);
  const staffName = order?.staff_name ?? staff.find((s) => String(s.id) === String(order?.staff_id))?.name ?? '';

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    try {
      toast.success(await adminApi.commission(order.id, { commission_amount: amount }));
      onClose();
      onSaved();
    } catch (err) {
      setErrors(err.errors ?? {});
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={Boolean(order)} onClose={onClose} title="Add Sale & Track Commission">
      <form onSubmit={save} className="space-y-4">
        <FormInput label="Staff" value={staffName} readOnly />
        <FormInput label="Total Sale Amount" value={order?.grand_total ?? ''} readOnly />
        <FormInput
          label="Commission Amount"
          type="number"
          min="0"
          step="0.01"
          required
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          error={errors.commission_amount?.[0]}
          hint="0 = commission unpaid; more than 0 marks it paid."
        />
        <div className="flex justify-end">
          <Button type="submit" loading={busy}>
            Save Sale
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function BankModal({ order, onClose }) {
  const b = order?.bank;
  const rows = b
    ? b.upi_id
      ? [
          ['Payment Mode', b.paymentmode],
          ['UPI ID', b.upi_id],
          ['UPI Name', b.upiname],
        ]
      : [
          ['Bank Name', b.bankname],
          ['Account Number', b.account_number],
          ['IFSC Code', b.ifsccode],
        ]
    : [];
  return (
    <Modal open={Boolean(order)} onClose={onClose} title="Bank Details">
      {b ? (
        <dl className="divide-y divide-slate-100 rounded-lg border border-slate-200 text-sm">
          {[...rows, ['UTR NO.', order.utrnumber]].map(([k, v]) => (
            <div key={k} className="grid grid-cols-2 gap-4 px-4 py-2.5">
              <dt className="font-medium text-slate-500">{k}</dt>
              <dd className="text-slate-900">{v || '—'}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="text-sm text-red-600">No bank details found for this user.</p>
      )}
    </Modal>
  );
}
