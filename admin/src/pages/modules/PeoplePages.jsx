import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { modApi } from '../../api/admin';
import { Field, FieldGrid, inputCls } from '../../components/form/Fields';
import { initialValues } from '../../components/form/ResourcePage';
import { ActionMenu } from '../../components/ui/ActionMenu';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Loader } from '../../components/ui/Loader';
import { Modal } from '../../components/ui/Modal';
import { PageHeader } from '../../components/ui/PageHeader';
import { Pagination } from '../../components/ui/Pagination';
import { Table } from '../../components/ui/Table';
import { env } from '../../config/env';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useDebounce } from '../../hooks/useDebounce';

const ROLE = { 4: 'Staff', 5: 'Manager' };

/** Customer (AdminCustomerController::index / status / destroy) */
export function Customers() {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const page = Number(params.get('page')) || 1;
  const [search, setSearch] = useState(params.get('q') ?? '');
  const q = useDebounce(search.trim());
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(null);

  useEffect(() => {
    if ((params.get('q') ?? '') !== q) setParams(q ? { q } : {}, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const load = useCallback(() => {
    setLoading(true);
    modApi
      .get('customers', { page, per_page: 25, q: params.get('q') || undefined })
      .then(setResult)
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [page, params, toast]);
  useEffect(load, [load]);

  async function toggle(row) {
    try {
      toast.success(await modApi.patch(`customers/${row.id}/status`, { status: Number(row.status) === 1 ? 0 : 1 }));
      load();
    } catch (err) {
      toast.error(err.message);
    }
  }

  const rows = result?.data ?? [];
  const columns = [
    { key: '_n', header: '#', render: (r) => (result?.from ?? 1) + rows.indexOf(r), className: 'w-12' },
    {
      key: 'name',
      header: 'Name',
      render: (r) => (
        <div>
          <div className="text-slate-900">{r.name || '—'}</div>
          <div className="text-xs text-slate-500">{r.email || ''}</div>
        </div>
      ),
    },
    { key: 'phone', header: 'Phone No.' },
    {
      key: 'address',
      header: 'Address',
      render: (r) => <span className="block max-w-xs truncate">{[r.address, r.city, r.state, r.pincode].filter(Boolean).join(', ') || '—'}</span>,
    },
    { key: 'created_at', header: 'Joined' },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <button type="button" onClick={() => toggle(r)} title="Click to change">
          {Number(r.status) === 1 ? <Badge tone="green">Activated</Badge> : <Badge tone="red">Deactivated</Badge>}
        </button>
      ),
    },
    { key: 'actions', header: 'Action', render: (r) => <ActionMenu items={[{ label: 'Delete', danger: true, onClick: () => setDeleting(r) }]} /> },
  ];

  return (
    <div>
      <PageHeader title="Customer" subtitle={result ? `${result.total.toLocaleString('en-IN')} customers` : undefined} />
      <div className="mb-4 max-w-sm">
        <label htmlFor="cust-search" className="sr-only">
          Search customers
        </label>
        <input id="cust-search" type="search" className={inputCls} placeholder="Search name, phone or email" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      <Table columns={columns} rows={rows} loading={loading} />
      <div className="mt-4">
        <Pagination
          meta={result}
          onPageChange={(p) =>
            setParams((prev) => {
              const n = new URLSearchParams(prev);
              n.set('page', String(p));
              return n;
            })
          }
        />
      </div>
      <ConfirmDialog
        open={Boolean(deleting)}
        message={`Delete ${deleting?.name || deleting?.phone || 'this customer'}? The account is deactivated and hidden.`}
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          try {
            toast.success(await modApi.del(`customers/${deleting.id}`));
            load();
          } catch (err) {
            toast.error(err.message);
          }
        }}
      />
    </div>
  );
}

const EMP_FIELDS = (isEdit) => [
  { name: 'role', column: 'type', label: 'Role', type: 'radio', options: [[4, 'Staff'], [5, 'Manager']], full: true },
  { name: 'name', label: 'Name', required: true },
  { name: 'email', label: 'Email', type: 'email', required: true },
  { name: 'phone', label: 'Phone', required: true },
  { name: 'password', label: isEdit ? 'New Password' : 'Password', type: 'password', required: !isEdit, hint: isEdit ? 'Leave empty to keep the current password' : 'At least 6 characters' },
  { name: 'address', label: 'Address', type: 'textarea', rows: 2, required: true },
];

/** Employee (UserController::employee_list / users_store / employee_update / employee_delete) */
export function Employees() {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const load = useCallback(() => {
    setLoading(true);
    modApi
      .get('employees')
      .then(setRows)
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [toast]);
  useEffect(load, [load]);

  const columns = [
    { key: '_n', header: '#', render: (r) => rows.indexOf(r) + 1, className: 'w-12' },
    { key: 'type', header: 'Role', render: (r) => <Badge tone={Number(r.type) === 5 ? 'indigo' : 'blue'}>{ROLE[r.type] ?? r.type}</Badge> },
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'phone', header: 'Phone' },
    { key: 'address', header: 'Address', render: (r) => <span className="block max-w-xs truncate">{r.address ?? '—'}</span> },
    {
      key: 'actions',
      header: 'Action',
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <Button size="sm" variant="secondary" onClick={() => setEditing(r)}>
            Edit
          </Button>
          <ActionMenu items={[{ label: 'Delete', danger: true, hidden: Number(r.type) !== 4, onClick: () => setDeleting(r) }]} />
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader title="Employee" subtitle={`${rows.length} employees`} actions={<Button onClick={() => setEditing({})}>Add Employee</Button>} />
      <Table columns={columns} rows={rows} loading={loading} />
      <EmployeeForm row={editing} onClose={() => setEditing(null)} onSaved={() => (setEditing(null), load())} />
      <ConfirmDialog
        open={Boolean(deleting)}
        message={`Delete ${deleting?.name}? They will no longer be able to log in.`}
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          try {
            toast.success(await modApi.del(`employees/${deleting.id}`));
            load();
          } catch (err) {
            toast.error(err.message);
          }
        }}
      />
    </div>
  );
}

function EmployeeForm({ row, onClose, onSaved }) {
  const toast = useToast();
  const isEdit = Boolean(row?.id);
  const fields = EMP_FIELDS(isEdit);
  const [values, setValues] = useState({});
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (row) {
      setValues({ ...initialValues(fields, isEdit ? row : null, { role: 4 }), password: '' });
      setErrors({});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [row]);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = isEdit ? await modApi.post(`employees/${row.id}`, values) : await modApi.post('employees', values);
      toast.success(res.message);
      onSaved();
    } catch (err) {
      setErrors(err.errors ?? {});
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal open={Boolean(row)} onClose={onClose} title={isEdit ? 'Edit Employee' : 'Add Employee'} size="lg">
      <form onSubmit={submit} className="space-y-5">
        <FieldGrid fields={fields} values={values} errors={errors} onChange={(k, v) => setValues((s) => ({ ...s, [k]: v }))} />
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={busy}>
            {isEdit ? 'Update' : 'Save'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

const PERM_LABELS = {
  genralsetting: 'General Settings',
  websitecontent: 'Website Content',
  managewhatsapp: 'Manage Whatsapp',
  customercare: 'Customer Care',
  managenumber: 'Manage Numbers',
  faqs: 'FAQs',
  websiteslider: 'Website Slider',
  managesection: 'Manage Section',
  productcategories: 'Product Categories',
  employee: 'Employee',
  customer: 'Customer',
  gallery: 'Gallery',
  paymentgateway: 'Payment Gateway',
  notification: 'Notification',
  product: 'Product',
  order: 'Order',
  possale: 'Pos Sale (and Cancel Orders)',
  cancelorders: 'Cancel Orders',
};

/** Role Permission (ProductController::rolepermissionview / rolepermissionstore) — super admin only */
export function RolePermission() {
  const toast = useToast();
  const [role, setRole] = useState('4');
  const [people, setPeople] = useState([]);
  const [userId, setUserId] = useState('');
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setUserId('');
    setData(null);
    modApi.get('employees', { role }).then(setPeople).catch((err) => toast.error(err.message));
  }, [role, toast]);
  useEffect(() => {
    if (!userId) return;
    setData(null);
    modApi
      .get('role-permissions', { user_id: userId })
      .then(setData)
      .catch((err) => toast.error(err.message));
  }, [userId, toast]);

  async function save() {
    setBusy(true);
    try {
      toast.success((await modApi.post('role-permissions', { employee_id: userId, permissions: data.permissions })).message);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  const set = (k, v) => setData((d) => ({ ...d, permissions: { ...d.permissions, [k]: v } }));
  return (
    <div className="max-w-3xl">
      <PageHeader title="Role Permission" subtitle="Choose which sections an employee can open." />
      <div className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-2">
        <Field field={{ name: 'role', label: 'Select Role', type: 'radio', options: [['4', 'Staff'], ['5', 'Manager']] }} value={role} onChange={(_k, v) => setRole(String(v))} />
        <Field field={{ name: 'employee', label: 'Select Employee', type: 'select', options: people.map((p) => [p.id, p.name]), placeholder: 'Select employee' }} value={userId} onChange={(_k, v) => setUserId(v)} />
      </div>
      {userId && !data ? <Loader /> : null}
      {data ? (
        <div className="mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          {!data.saved ? <p className="mb-4 text-sm text-slate-500">No permissions saved for this employee yet — showing the defaults.</p> : null}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.keys.map((k) => (
              <label key={k} className="flex items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
                <input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-600" checked={Boolean(data.permissions[k])} onChange={(e) => set(k, e.target.checked)} />
                {PERM_LABELS[k] ?? k}
              </label>
            ))}
          </div>
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setData((d) => ({ ...d, permissions: Object.fromEntries(d.keys.map((k) => [k, true])) }))}>
              Select all
            </Button>
            <Button onClick={save} loading={busy}>
              Save permissions
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/** Deeplinking (staff): product link that credits the staff member — /product/show/{variant}/{staff id} */
export function Deeplinking() {
  const { session } = useAuth();
  const [products, setProducts] = useState([]);
  const [variant, setVariant] = useState('');
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    modApi.get('options/products').then(setProducts).catch(() => {});
  }, []);
  const url = variant ? `${env.websiteUrl}/product/show/${variant}/${session?.user?.id}` : '';
  async function copy() {
    if (!url) return;
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }
  return (
    <div className="max-w-2xl">
      <PageHeader title="Deeplinking" subtitle="Share a product link; orders through it are linked to you." />
      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <Field field={{ name: 'p', label: 'Product', type: 'select', options: products.map((p) => [p.variant_id, p.name]), placeholder: 'Select a product' }} value={variant} onChange={(_k, v) => setVariant(v)} />
        <div>
          <label htmlFor="deeplink" className="mb-1 block text-sm font-medium text-slate-700">
            Link
          </label>
          <div className="flex">
            <input id="deeplink" readOnly value={url} placeholder="Select a product to generate the link" className={`${inputCls} rounded-r-none`} />
            <button type="button" onClick={copy} disabled={!url} className="rounded-r-md border border-l-0 border-slate-300 bg-slate-50 px-4 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50">
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
