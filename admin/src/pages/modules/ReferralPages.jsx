import { useCallback, useEffect, useState } from 'react';
import { modApi } from '../../api/admin';
import { api } from '../../api/client';
import { inputCls } from '../../components/form/Fields';
import { ActionMenu } from '../../components/ui/ActionMenu';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Loader } from '../../components/ui/Loader';
import { Modal } from '../../components/ui/Modal';
import { PageHeader } from '../../components/ui/PageHeader';
import { Table } from '../../components/ui/Table';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const PSTATUS = { 0: ['Waiting', 'amber'], 1: ['Approved', 'green'], 2: ['Rejected', 'slate'], 3: ['Paused', 'red'] };
const CSTATUS = { pending: ['Waiting for delivery', 'amber'], earned: ['Earned — to pay', 'green'], paid: ['Paid', 'indigo'], cancelled: ['Cancelled', 'slate'] };
const patch = (path, body) => api.patch(`/api/admin/${path}`, body).then((r) => r.data.message);

function Copy({ text, label = 'Copy link' }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setDone(true);
        setTimeout(() => setDone(false), 1500);
      }}
      className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
    >
      {done ? 'Copied' : label}
    </button>
  );
}
const waLink = (text) => `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;

/** Referral program: invite links (staff), partner requests and approvals, partner commission and payouts. */
export default function Referrals() {
  const toast = useToast();
  const { isType } = useAuth();
  const canManage = isType('1', '5');
  const [tab, setTab] = useState('partners');
  const [status, setStatus] = useState('');
  const [partners, setPartners] = useState([]);
  const [invites, setInvites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [approving, setApproving] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [newInvite, setNewInvite] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    Promise.all([modApi.get('referrals/partners', status === '' ? {} : { status }), modApi.get('referrals/invites')])
      .then(([p, i]) => {
        setPartners(p);
        setInvites(i);
      })
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [status, toast]);
  useEffect(load, [load]);

  const [creating, setCreating] = useState(false);
  async function changeStatus(p, s) {
    if (s === 2 && !window.confirm(`Reject the request from ${p.name}?`)) return;
    try {
      toast.success(await patch(`referrals/partners/${p.id}/status`, { status: s }));
      load();
    } catch (err) {
      toast.error(err.message);
    }
  }

  const waiting = partners.filter((p) => Number(p.status) === 0).length;
  const partnerCols = [
    {
      key: 'name',
      header: 'Partner',
      render: (p) => (
        <div>
          <div className="font-medium text-slate-900">{p.name}</div>
          <div className="text-xs text-slate-500">
            {p.phone}
            {p.city ? ` · ${p.city}` : ''}
          </div>
        </div>
      ),
    },
    { key: 'staff_name', header: 'Staff', render: (p) => p.staff_name ?? '—' },
    {
      key: 'status',
      header: 'Status',
      render: (p) => {
        const [l, t] = PSTATUS[p.status] ?? PSTATUS[0];
        return <Badge tone={t}>{l}</Badge>;
      },
    },
    { key: 'commission_percent', header: '%', render: (p) => (p.commission_percent != null ? `${Number(p.commission_percent)}%` : '—') },
    { key: 'referred', header: 'Joined', className: 'text-right' },
    { key: 'sales', header: 'Their purchases', render: (p) => inr(p.sales) },
    {
      key: 'money',
      header: 'Commission',
      render: (p) => (
        <div className="text-xs leading-5">
          <div>
            To pay: <strong className="text-emerald-700">{inr(p.earned)}</strong>
          </div>
          <div className="text-slate-500">
            Paid {inr(p.paid)} · Waiting {inr(p.pending)}
          </div>
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Action',
      render: (p) => (
        <div className="flex items-center gap-1.5">
          {Number(p.status) === 0 && canManage ? (
            <Button size="sm" onClick={() => setApproving(p)}>
              Approve
            </Button>
          ) : (
            <Button size="sm" variant="secondary" onClick={() => setViewing(p.id)}>
              Details
            </Button>
          )}
          <ActionMenu
            items={[
              { label: 'Details', onClick: () => setViewing(p.id), hidden: Number(p.status) !== 0 || !canManage },
              { label: 'Copy referral link', hidden: !p.ref_url, onClick: () => navigator.clipboard.writeText(p.ref_url).then(() => toast.success('Link copied')) },
              { label: 'Change commission %', hidden: !canManage || Number(p.status) === 0 || Number(p.status) === 2, onClick: () => setApproving({ ...p, change: true }) },
              { label: 'Pause partner', hidden: !canManage || Number(p.status) !== 1, onClick: () => changeStatus(p, 3) },
              { label: 'Make active again', hidden: !canManage || Number(p.status) !== 3, onClick: () => changeStatus(p, 1) },
              { label: 'Reject request', danger: true, hidden: !canManage || Number(p.status) !== 0, onClick: () => changeStatus(p, 2) },
            ]}
          />
        </div>
      ),
    },
  ];

  const inviteCols = [
    {
      key: 'user_name',
      header: 'For customer',
      render: (i) =>
        i.user_id ? (
          <div>
            <div className="font-medium text-slate-900">{i.user_name || 'Customer'}</div>
            <div className="text-xs text-slate-500">
              {i.user_phone}
              {i.label ? ` · ${i.label}` : ''}
            </div>
          </div>
        ) : (
          i.label || '—'
        ),
    },
    { key: 'staff_name', header: 'Created by' },
    { key: 'url', header: 'Invite link', render: (i) => <span className="block max-w-xs truncate text-xs text-slate-600">{i.url}</span> },
    { key: 'applications', header: 'Requests', className: 'text-right' },
    {
      key: 'status',
      header: 'Status',
      render: (i) => (i.used_at ? <Badge tone="indigo">Form filled</Badge> : Number(i.status) === 1 ? <Badge tone="green">Waiting for form</Badge> : <Badge>Off</Badge>),
    },
    {
      key: 'a',
      header: 'Share',
      render: (i) => (
        <div className="flex items-center gap-1.5">
          <Copy text={i.url} />
          <a href={waLink(`Become a Right Human partner and earn on every order. Fill this form: ${i.url}`)} target="_blank" rel="noopener noreferrer" className="rounded-md bg-[#25D366] px-2.5 py-1 text-xs font-medium text-white">
            WhatsApp
          </a>
          {i.used_at ? null : <button
            type="button"
            className="text-xs text-slate-500 hover:underline"
            onClick={async () => {
              try {
                toast.success(await patch(`referrals/invites/${i.id}/status`, { status: Number(i.status) ? 0 : 1 }));
                load();
              } catch (err) {
                toast.error(err.message);
              }
            }}
          >
            {Number(i.status) ? 'Turn off' : 'Turn on'}
          </button>}
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Referral Program"
        subtitle="Invite people as partners. Approved partners get a link; customers who join with it earn the partner a commission on every delivered order."
        actions={<Button onClick={() => setCreating(true)}>Create invite link</Button>}
      />
      <div className="mb-4 flex flex-wrap items-center gap-2" role="tablist">
        {[
          ['partners', `Partners & requests${waiting ? ` (${waiting} waiting)` : ''}`],
          ['invites', 'Invite links'],
        ].map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-full px-4 py-1.5 text-sm font-medium ${tab === k ? 'bg-brand-600 text-white' : 'border border-slate-300 bg-white text-slate-700'}`}>
            {l}
          </button>
        ))}
        {tab === 'partners' ? (
          <select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)} className="ml-auto rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm">
            <option value="">All</option>
            <option value="0">Waiting</option>
            <option value="1">Approved</option>
            <option value="3">Paused</option>
            <option value="2">Rejected</option>
          </select>
        ) : null}
      </div>
      {tab === 'partners' ? (
        <Table columns={partnerCols} rows={partners} loading={loading} emptyMessage="No partner requests yet. Create an invite link and share it." />
      ) : (
        <Table columns={inviteCols} rows={invites} loading={loading} emptyMessage="No invite links yet." />
      )}

      <Modal open={Boolean(newInvite)} onClose={() => setNewInvite(null)} title="Invite link ready">
        {newInvite ? (
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              Personal link for <strong>{newInvite.user?.name || 'the customer'}</strong> ({newInvite.user?.phone}). Send it to them; they fill a short form with this mobile number and the
              request shows under Partners for you and the admin. The link works once.
            </p>
            <input readOnly value={newInvite.url} className={inputCls} aria-label="Invite link" />
            <div className="flex gap-2">
              <Copy text={newInvite.url} />
              <a href={waLink(`Become a Right Human partner and earn on every order. Fill this form: ${newInvite.url}`)} target="_blank" rel="noopener noreferrer" className="rounded-md bg-[#25D366] px-3 py-1.5 text-sm font-medium text-white">
                Share on WhatsApp
              </a>
            </div>
          </div>
        ) : null}
      </Modal>
      <CreateInviteModal
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={(inv) => {
          setCreating(false);
          setNewInvite(inv);
          setTab('invites');
          load();
        }}
      />
      <ApproveModal partner={approving} onClose={() => setApproving(null)} onDone={load} />
      <PartnerDetail id={viewing} onClose={() => setViewing(null)} onChange={load} canManage={canManage} />
    </div>
  );
}

function ApproveModal({ partner, onClose, onDone }) {
  const toast = useToast();
  const [percent, setPercent] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setPercent(partner?.commission_percent != null ? String(Number(partner.commission_percent)) : '');
    setNote('');
  }, [partner]);
  if (!partner) return null;
  async function save(e) {
    e.preventDefault();
    setBusy(true);
    try {
      if (partner.change) toast.success(await patch(`referrals/partners/${partner.id}/percent`, { commission_percent: percent }));
      else toast.success((await modApi.post(`referrals/partners/${partner.id}/approve`, { commission_percent: percent, note })).message);
      onClose();
      onDone();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal open onClose={onClose} title={partner.change ? `Commission for ${partner.name}` : `Approve ${partner.name}`}>
      <form onSubmit={save} className="space-y-4">
        {!partner.change ? (
          <dl className="grid grid-cols-2 gap-x-4 gap-y-1 rounded-lg bg-slate-50 p-3 text-sm">
            <dt className="text-slate-500">Mobile</dt>
            <dd>{partner.phone}</dd>
            <dt className="text-slate-500">City</dt>
            <dd>{[partner.city, partner.state].filter(Boolean).join(', ') || '—'}</dd>
            <dt className="text-slate-500">Work</dt>
            <dd>{partner.occupation || '—'}</dd>
            <dt className="text-slate-500">Message</dt>
            <dd className="col-span-1">{partner.message || '—'}</dd>
            <dt className="text-slate-500">Staff</dt>
            <dd>{partner.staff_name || '—'}</dd>
          </dl>
        ) : null}
        <label className="block text-sm font-medium text-slate-700">
          Commission % on each delivered order
          <input type="number" min="0.1" max="50" step="0.1" required value={percent} onChange={(e) => setPercent(e.target.value)} className={`${inputCls} mt-1`} />
          <span className="mt-1 block text-xs font-normal text-slate-500">{partner.change ? 'Applies to orders placed from now on.' : 'You can change it later.'}</span>
        </label>
        {!partner.change ? (
          <label className="block text-sm font-medium text-slate-700">
            Note (optional, only for admins)
            <input value={note} onChange={(e) => setNote(e.target.value)} className={`${inputCls} mt-1`} />
          </label>
        ) : null}
        <p className="text-xs text-slate-500">Approving creates the partner&apos;s account with this mobile number (if it does not exist) and their referral link.</p>
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={busy}>
            {partner.change ? 'Save' : 'Approve partner'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function PartnerDetail({ id, onClose, onChange, canManage }) {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [selected, setSelected] = useState([]);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => {
    if (!id) return;
    setData(null);
    setSelected([]);
    modApi.get(`referrals/partners/${id}`).then(setData).catch((err) => toast.error(err.message));
  }, [id, toast]);
  useEffect(load, [load]);
  if (!id) return null;

  const earned = data?.commissions.filter((c) => c.status_label === 'earned') ?? [];
  const selectedTotal = earned.filter((c) => selected.includes(c.id)).reduce((s, c) => s + Number(c.amount), 0);
  async function pay() {
    if (!selected.length) return;
    setBusy(true);
    try {
      toast.success((await modApi.post('referrals/commissions/pay', { ids: selected, note })).message);
      setNote('');
      load();
      onChange();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }
  const p = data?.partner;
  return (
    <Modal open onClose={onClose} title={p ? p.name : 'Partner'} size="lg">
      {!data ? (
        <Loader />
      ) : (
        <div className="max-h-[70vh] space-y-5 overflow-y-auto pr-1">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ['People joined', p.referred],
              ['Their purchases', inr(p.sales)],
              ['To pay', inr(p.earned)],
              ['Paid', inr(p.paid)],
            ].map(([l, v]) => (
              <div key={l} className="rounded-xl border border-slate-200 p-3">
                <p className="text-xs text-slate-500">{l}</p>
                <p className="text-lg font-semibold text-slate-900">{v}</p>
              </div>
            ))}
          </div>
          {p.ref_url ? (
            <div className="flex flex-wrap items-center gap-2 rounded-lg bg-slate-50 p-3 text-sm">
              <span className="text-slate-500">Link:</span>
              <span className="truncate font-medium">{p.ref_url}</span>
              <Copy text={p.ref_url} />
              <span className="text-slate-500">· {Number(p.commission_percent)}% · {p.phone}</span>
            </div>
          ) : null}

          <section>
            <h3 className="mb-2 text-sm font-semibold text-slate-900">Commission</h3>
            {data.commissions.length ? (
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-xs uppercase text-slate-500">
                    {canManage ? <th className="py-2 pr-2" aria-label="Select" /> : null}
                    <th className="py-2 pr-2">Order</th>
                    <th className="py-2 pr-2">Customer</th>
                    <th className="py-2 pr-2 text-right">Order</th>
                    <th className="py-2 pr-2 text-right">Commission</th>
                    <th className="py-2 pr-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.commissions.map((c) => {
                    const [l, t] = CSTATUS[c.status_label] ?? ['—', 'slate'];
                    return (
                      <tr key={c.id}>
                        {canManage ? (
                          <td className="py-2 pr-2">
                            {c.status_label === 'earned' ? (
                              <input
                                type="checkbox"
                                aria-label={`Select order ${c.order_number}`}
                                checked={selected.includes(c.id)}
                                onChange={(e) => setSelected((s) => (e.target.checked ? [...s, c.id] : s.filter((x) => x !== c.id)))}
                              />
                            ) : null}
                          </td>
                        ) : null}
                        <td className="py-2 pr-2">#{c.order_number}</td>
                        <td className="py-2 pr-2">{c.customer_name || c.customer_phone || '—'}</td>
                        <td className="py-2 pr-2 text-right">{inr(c.order_amount)}</td>
                        <td className="py-2 pr-2 text-right font-semibold">
                          {inr(c.amount)} <span className="text-xs font-normal text-slate-500">({Number(c.percent)}%)</span>
                        </td>
                        <td className="py-2 pr-2">
                          <Badge tone={t}>{l}</Badge>
                          {c.payout_note ? <div className="text-xs text-slate-500">{c.payout_note}</div> : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : (
              <p className="text-sm text-slate-500">No orders from referred customers yet.</p>
            )}
            {canManage && earned.length ? (
              <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                <button type="button" className="text-sm text-emerald-800 underline" onClick={() => setSelected(earned.map((c) => c.id))}>
                  Select all earned
                </button>
                <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Payment note (UPI / bank ref)" className="min-w-0 flex-1 rounded-md border border-slate-300 px-2 py-1.5 text-sm" aria-label="Payment note" />
                <Button size="sm" onClick={pay} loading={busy} disabled={!selected.length}>
                  Mark {inr(selectedTotal)} paid
                </Button>
              </div>
            ) : null}
          </section>

          <section>
            <h3 className="mb-2 text-sm font-semibold text-slate-900">Customers who joined with the link</h3>
            {data.customers.length ? (
              <ul className="divide-y divide-slate-100 text-sm">
                {data.customers.map((c) => (
                  <li key={c.user_id} className="flex justify-between gap-3 py-2">
                    <span>
                      {c.name || 'Customer'} · {c.phone} <span className="text-xs text-slate-500">({c.source ?? 'web'}, {String(c.joined_at ?? '').slice(0, 10)})</span>
                    </span>
                    <span className="text-slate-700">
                      {c.orders} orders · {inr(c.spent)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-500">Nobody has joined yet.</p>
            )}
          </section>
        </div>
      )}
    </Modal>
  );
}

/** Create a personal invite: search and choose the customer who will become the partner. */
function CreateInviteModal({ open, onClose, onCreated }) {
  const toast = useToast();
  const [q, setQ] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [user, setUser] = useState(null);
  const [label, setLabel] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!open) {
      setQ('');
      setResults([]);
      setUser(null);
      setLabel('');
      setError(null);
    }
  }, [open]);

  useEffect(() => {
    if (!open || user || q.trim().length < 2) return setResults([]);
    setSearching(true);
    const t = setTimeout(() => {
      modApi
        .get('referrals/users', { q: q.trim() })
        .then(setResults)
        .catch((err) => toast.error(err.message))
        .finally(() => setSearching(false));
    }, 300);
    return () => clearTimeout(t);
  }, [q, open, user, toast]);

  async function save(e) {
    e.preventDefault();
    if (!user) return setError('Choose the customer this invite is for.');
    setBusy(true);
    setError(null);
    try {
      const res = await modApi.post('referrals/invites', { user_id: user.id, label });
      onCreated(res.data);
    } catch (err) {
      setError(err.errors?.user_id?.[0] ?? err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Create invite link">
      <form onSubmit={save} className="space-y-4">
        <div>
          <label htmlFor="inv-user" className="block text-sm font-medium text-slate-700">
            Customer who will refer (partner)
          </label>
          {user ? (
            <div className="mt-1 flex items-center justify-between rounded-lg border border-brand-500/40 bg-brand-50 px-3 py-2 text-sm">
              <span>
                <strong>{user.name || 'Customer'}</strong> · {user.phone}
              </span>
              <button type="button" className="text-xs font-medium text-brand-700 hover:underline" onClick={() => setUser(null)}>
                Change
              </button>
            </div>
          ) : (
            <>
              <input id="inv-user" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or mobile number" className={`${inputCls} mt-1`} autoComplete="off" />
              {q.trim().length >= 2 ? (
                <ul className="mt-1 max-h-56 overflow-y-auto rounded-lg border border-slate-200 bg-white text-sm" role="listbox" aria-label="Customers">
                  {searching ? <li className="px-3 py-2 text-slate-500">Searching…</li> : null}
                  {!searching && !results.length ? <li className="px-3 py-2 text-slate-500">No customer found.</li> : null}
                  {results.map((r) => (
                    <li key={r.id}>
                      <button
                        type="button"
                        role="option"
                        aria-selected="false"
                        disabled={Boolean(r.partner)}
                        onClick={() => setUser(r)}
                        className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <span>
                          <span className="font-medium text-slate-900">{r.name || 'Customer'}</span> <span className="text-slate-500">· {r.phone || 'no mobile'}</span>
                        </span>
                        {r.partner ? <span className="text-xs text-slate-500">{r.partner === 'waiting' ? 'request waiting' : `partner (${r.partner})`}</span> : null}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-xs text-slate-500">Type at least 2 letters or digits.</p>
              )}
            </>
          )}
        </div>
        <label className="block text-sm font-medium text-slate-700">
          Note (optional)
          <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. met at Jaipur store" className={`${inputCls} mt-1`} />
        </label>
        {error ? (
          <p className="text-sm text-red-600" role="alert">
            {error}
          </p>
        ) : null}
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={busy}>
            Create link
          </Button>
        </div>
      </form>
    </Modal>
  );
}
