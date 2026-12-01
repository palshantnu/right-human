import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '../api/admin';
import { ActionMenu } from '../components/ui/ActionMenu';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Modal } from '../components/ui/Modal';
import { PageHeader } from '../components/ui/PageHeader';
import { Table } from '../components/ui/Table';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

/** Old ticketsupport page. Staff (type 4) see only tickets assigned to them and cannot assign/delete. */
export default function Tickets() {
  const toast = useToast();
  const { isType } = useAuth();
  const canManage = !isType('4');
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [staff, setStaff] = useState([]);
  const [assigning, setAssigning] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [viewing, setViewing] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    adminApi
      .tickets()
      .then(setRows)
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [toast]);
  useEffect(load, [load]);
  useEffect(() => {
    if (canManage) adminApi.staff().then(setStaff).catch(() => {});
  }, [canManage]);

  async function toggle(row) {
    // Open ("open in progress", as the app creates it) <-> closed
    const next = row.status === 'closed' ? 'open in progress' : 'closed';
    try {
      toast.success(await adminApi.ticketStatus(row.id, next));
      load();
    } catch (err) {
      toast.error(err.message);
    }
  }

  const columns = [
    { key: 'n', header: '#', render: (row) => rows.indexOf(row) + 1, className: 'w-12' },
    {
      key: 'name',
      header: 'Name',
      render: (row) => (
        <div>
          <div className="text-slate-900">{row.name ?? row.user_name ?? '—'}</div>
          <div className="text-xs text-slate-500">{row.email}</div>
        </div>
      ),
    },
    { key: 'phone', header: 'Mobile', render: (row) => row.phone ?? row.mobile ?? '—' },
    { key: 'order_number', header: 'Order Number' },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <Badge tone={row.status === 'closed' ? 'green' : row.status ? 'amber' : 'slate'}>{row.status ?? '—'}</Badge>,
    },
    { key: 'staff_name', header: 'Assigned To' },
    {
      key: 'description',
      header: 'Description',
      render: (row) => (
        <button type="button" onClick={() => setViewing(row)} className="block max-w-48 truncate text-left text-slate-700 hover:text-brand-600" title="Read full description">
          {row.description ?? '—'}
        </button>
      ),
    },
    {
      key: 'actions',
      header: 'Action',
      render: (row) => (
        <div className="flex items-center gap-1.5">
          <Button size="sm" variant="secondary" onClick={() => toggle(row)}>
            {row.status === 'closed' ? 'Reopen' : 'Mark closed'}
          </Button>
          <ActionMenu
            items={[
              { label: 'Read description', onClick: () => setViewing(row) },
              { label: 'Assign Staff', onClick: () => setAssigning(row), hidden: !canManage },
              { label: 'Delete', onClick: () => setDeleting(row), danger: true, hidden: !canManage },
            ]}
          />
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader title="Ticket" subtitle={`${rows.length} tickets`} />
      <Table columns={columns} rows={rows} loading={loading} emptyMessage="No tickets." />

      <Modal open={Boolean(viewing)} onClose={() => setViewing(null)} title={`Ticket from ${viewing?.name ?? viewing?.user_name ?? ''}`}>
        <dl className="space-y-3 text-sm">
          <div>
            <dt className="font-medium text-slate-500">Subject</dt>
            <dd>{viewing?.subject ?? '—'}</dd>
          </div>
          <div>
            <dt className="font-medium text-slate-500">Description</dt>
            <dd className="whitespace-pre-wrap">{viewing?.description ?? '—'}</dd>
          </div>
          <div>
            <dt className="font-medium text-slate-500">Created</dt>
            <dd>{viewing?.created_at ?? '—'}</dd>
          </div>
        </dl>
      </Modal>
      <AssignModal ticket={assigning} staff={staff} onClose={() => setAssigning(null)} onSaved={load} />
      <ConfirmDialog
        open={Boolean(deleting)}
        message="Delete this ticket? This cannot be undone."
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          try {
            toast.success(await adminApi.deleteTicket(deleting.id));
            load();
          } catch (err) {
            toast.error(err.message);
          }
        }}
      />
    </div>
  );
}

function AssignModal({ ticket, staff, onClose, onSaved }) {
  const toast = useToast();
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => setValue(ticket?.assigned_to ?? ''), [ticket]);

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    try {
      toast.success(await adminApi.ticketAssign(ticket.id, value));
      onClose();
      onSaved();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={Boolean(ticket)} onClose={onClose} title="Assign Staff to Ticket">
      <form onSubmit={save} className="space-y-4">
        <div>
          <label htmlFor="ticket-staff" className="mb-1 block text-sm font-medium text-slate-700">
            Staff
          </label>
          <select
            id="ticket-staff"
            required
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="block w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
          >
            <option value="">-- Select Staff --</option>
            {staff.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex justify-end">
          <Button type="submit" loading={busy} disabled={!value}>
            Assign
          </Button>
        </div>
      </form>
    </Modal>
  );
}
