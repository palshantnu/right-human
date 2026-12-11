import { useCallback, useEffect, useState } from 'react';
import { modApi } from '../../api/admin';
import { api } from '../../api/client';
import { inputCls } from '../../components/form/Fields';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Loader } from '../../components/ui/Loader';
import { Modal } from '../../components/ui/Modal';
import { PageHeader } from '../../components/ui/PageHeader';
import { Table } from '../../components/ui/Table';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const usd = (n) => `$${Number(n || 0).toFixed(Number(n) < 1 ? 4 : 2)}`;
const num = (n) => Number(n || 0).toLocaleString('en-IN');
const FEATURE = { consultant: 'Business Consultant', product_finder: 'Product Finder', order: 'Order Assistant', search: 'AI search' };
const DOC_STATUS = { draft: ['Draft — not used yet', 'amber'], approved: ['Approved — AI uses it', 'green'], archived: ['Archived', 'slate'] };
const CATEGORIES = ['faq', 'policy', 'guide', 'business', 'product', 'other'];
const today = () => new Date().toISOString().slice(0, 10);
const daysAgo = (d) => new Date(Date.now() - d * 86400000).toISOString().slice(0, 10);

/** AI assistant: usage and cost, conversation review, Knowledge Center, settings. */
export default function AiAssistant() {
  const [tab, setTab] = useState('overview');
  const tabs = { overview: 'Overview', conversations: 'Conversations', knowledge: 'Knowledge Center', settings: 'Settings' };
  return (
    <div>
      <PageHeader title="AI Assistant" subtitle="Right Human AI on the website and the app: what customers ask, what it costs, and what it is allowed to say." />
      <div role="tablist" className="mb-5 flex flex-wrap gap-2">
        {Object.entries(tabs).map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-full px-4 py-1.5 text-sm font-medium ${tab === k ? 'bg-brand-600 text-white' : 'border border-slate-300 bg-white text-slate-700'}`}>
            {l}
          </button>
        ))}
      </div>
      {tab === 'overview' && <Overview />}
      {tab === 'conversations' && <Conversations />}
      {tab === 'knowledge' && <Knowledge />}
      {tab === 'settings' && <Settings />}
    </div>
  );
}

function Range({ from, to, onChange }) {
  return (
    <div className="flex flex-wrap items-end gap-2">
      <label className="text-xs text-slate-600">
        From
        <input type="date" value={from} max={to} onChange={(e) => onChange({ from: e.target.value, to })} className={`${inputCls} mt-1 w-40`} />
      </label>
      <label className="text-xs text-slate-600">
        To
        <input type="date" value={to} min={from} max={today()} onChange={(e) => onChange({ from, to: e.target.value })} className={`${inputCls} mt-1 w-40`} />
      </label>
    </div>
  );
}

function Kpi({ label, value, hint, tone = 'text-slate-900' }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</div>
      <div className={`mt-1 text-2xl font-semibold ${tone}`}>{value}</div>
      {hint ? <div className="mt-1 text-xs text-slate-500">{hint}</div> : null}
    </div>
  );
}

function Overview() {
  const toast = useToast();
  const [range, setRange] = useState({ from: daysAgo(29), to: today() });
  const [data, setData] = useState(null);
  useEffect(() => {
    setData(null);
    modApi.get('ai/usage', range).then(setData).catch((err) => toast.error(err.message));
  }, [range, toast]);
  if (!data) return <Loader />;
  const t = data.totals;
  const maxDay = Math.max(...data.by_day.map((d) => d.calls), 1);
  const budgetUsed = data.monthly_budget_usd ? Math.min(100, (data.month_cost_usd / data.monthly_budget_usd) * 100) : 0;
  const rated = t.thumbs_up + t.thumbs_down;
  return (
    <div className="space-y-5">
      <Range {...range} onChange={setRange} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Questions answered" value={num(t.ok)} hint={`${num(t.people)} people · ${num(t.errors)} failed`} />
        <Kpi label="Estimated cost" value={usd(t.cost_usd)} hint={`${num(t.input_tokens + t.output_tokens)} tokens`} />
        <Kpi label="Helpful answers" value={rated ? `${Math.round((t.thumbs_up / rated) * 100)}%` : '—'} hint={`👍 ${t.thumbs_up} · 👎 ${t.thumbs_down}`} tone={rated && t.thumbs_up / rated < 0.7 ? 'text-amber-700' : 'text-emerald-700'} />
        <Kpi label="Average reply time" value={t.avg_latency_ms ? `${(t.avg_latency_ms / 1000).toFixed(1)}s` : '—'} hint={`${num(t.limited)} hit the daily limit`} />
      </div>
      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium text-slate-800">This month&apos;s spend</span>
          <span className="text-slate-600">
            {usd(data.month_cost_usd)} of {usd(data.monthly_budget_usd)} budget
          </span>
        </div>
        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-100">
          <div className={`h-full rounded-full ${budgetUsed >= 90 ? 'bg-red-500' : budgetUsed >= 70 ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${budgetUsed}%` }} />
        </div>
        <p className="mt-2 text-xs text-slate-500">When the budget is used up, the AI stops and customers see &quot;Talk to a person&quot;. Change the budget with AI_MONTHLY_BUDGET_USD on the server.</p>
      </div>
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="rounded-lg border border-slate-200 bg-white p-4 lg:col-span-2">
          <h3 className="text-sm font-semibold text-slate-800">Questions per day</h3>
          {data.by_day.length ? (
            <div className="mt-4 flex h-40 items-end gap-1" role="img" aria-label="Questions per day">
              {data.by_day.map((d) => (
                <div key={d.day} className="group relative flex h-full flex-1 flex-col items-center justify-end" title={`${d.day}: ${d.calls} questions, ${usd(d.cost_usd)}`}>
                  <div className="w-full max-w-8 rounded-t bg-brand-600/80 group-hover:bg-brand-700" style={{ height: `${Math.max(4, (d.calls / maxDay) * 100)}%` }} />
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-4 text-sm text-slate-500">No questions in this period.</p>
          )}
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <h3 className="text-sm font-semibold text-slate-800">By feature</h3>
          <ul className="mt-3 space-y-2 text-sm">
            {data.by_feature.map((f) => (
              <li key={f.feature} className="flex items-center justify-between gap-2">
                <span className="text-slate-700">{FEATURE[f.feature] ?? f.feature}</span>
                <span className="text-slate-500">
                  {num(f.calls)} · {usd(f.cost_usd)}
                </span>
              </li>
            ))}
            {!data.by_feature.length && <li className="text-slate-500">Nothing yet.</li>}
          </ul>
        </div>
      </div>
    </div>
  );
}

function Conversations() {
  const toast = useToast();
  const [range, setRange] = useState({ from: daysAgo(6), to: today() });
  const [feature, setFeature] = useState('');
  const [onlyBad, setOnlyBad] = useState(false);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(null);
  useEffect(() => {
    setLoading(true);
    modApi
      .get('ai/conversations', { ...range, ...(feature ? { feature } : {}), ...(onlyBad ? { rating: 'down' } : {}) })
      .then((d) => setRows(d.items))
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [range, feature, onlyBad, toast]);
  const cols = [
    { key: 'title', header: 'First question', render: (r) => <span className="line-clamp-2 max-w-md text-slate-900">{r.title}</span> },
    { key: 'feature', header: 'Feature', render: (r) => FEATURE[r.feature] ?? r.feature },
    { key: 'who', header: 'Customer', render: (r) => (r.user_id ? r.user_name || `User #${r.user_id}` : <span className="text-slate-500">Guest</span>) },
    { key: 'channel', header: 'Where', render: (r) => (r.channel === 'app' ? 'App' : 'Website') },
    { key: 'message_count', header: 'Messages', className: 'text-right' },
    { key: 'rating', header: 'Rating', render: (r) => (r.down ? <Badge tone="red">👎 {r.down}</Badge> : r.up ? <Badge tone="green">👍 {r.up}</Badge> : '—') },
    { key: 'last_message_at', header: 'Last message' },
    { key: 'view', header: '', render: (r) => <Button size="sm" variant="secondary" onClick={() => setOpen(r.id)}>Read</Button> },
  ];
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <Range {...range} onChange={setRange} />
        <label className="text-xs text-slate-600">
          Feature
          <select value={feature} onChange={(e) => setFeature(e.target.value)} className={`${inputCls} mt-1 w-48`}>
            <option value="">All</option>
            {['consultant', 'product_finder', 'order'].map((f) => (
              <option key={f} value={f}>
                {FEATURE[f]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2 pb-2 text-sm text-slate-700">
          <input type="checkbox" checked={onlyBad} onChange={(e) => setOnlyBad(e.target.checked)} /> Only 👎 answers
        </label>
      </div>
      <p className="text-xs text-slate-500">Phone numbers and emails customers type are hidden before saving. Chats older than the retention period are deleted automatically.</p>
      <Table columns={cols} rows={rows} loading={loading} emptyMessage="No conversations in this period." />
      {open && <ConversationModal id={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

function ConversationModal({ id, onClose }) {
  const toast = useToast();
  const [c, setC] = useState(null);
  useEffect(() => {
    modApi.get(`ai/conversations/${id}`).then(setC).catch((err) => toast.error(err.message));
  }, [id, toast]);
  return (
    <Modal open onClose={onClose} title={c ? `${FEATURE[c.feature] ?? c.feature} · ${c.guest ? 'Guest' : c.user_name || `User #${c.user_id}`}` : 'Conversation'} size="lg">
      {!c ? (
        <Loader />
      ) : (
        <div className="max-h-[65vh] space-y-3 overflow-y-auto">
          {c.messages.map((m) => (
            <div key={m.id} className={m.role === 'user' ? 'ml-10 rounded-lg bg-brand-600/10 p-3' : 'mr-10 rounded-lg border border-slate-200 bg-white p-3'}>
              <div className="mb-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <strong className="text-slate-700">{m.role === 'user' ? 'Customer' : 'AI'}</strong>
                <span>{m.created_at}</span>
                {m.tools ? <span>· used {m.tools.replaceAll(',', ', ')}</span> : null}
                {m.rating === 1 && <Badge tone="green">👍</Badge>}
                {m.rating === -1 && <Badge tone="red">👎{m.comment ? ` ${m.comment}` : ''}</Badge>}
              </div>
              <p className="whitespace-pre-wrap text-sm text-slate-800">{m.content}</p>
              {m.cards?.length ? <p className="mt-2 text-xs text-slate-500">Products shown: {m.cards.map((x) => x.name).join(', ')}</p> : null}
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}

function Knowledge() {
  const toast = useToast();
  const { isType } = useAuth();
  const canManage = isType('1', '5');
  const [filter, setFilter] = useState({ status: '', category: '', q: '' });
  const [data, setData] = useState({ items: [], counts: {} });
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [importing, setImporting] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    const params = Object.fromEntries(Object.entries(filter).filter(([, v]) => v));
    modApi
      .get('ai/knowledge', params)
      .then(setData)
      .catch((err) => toast.error(err.message))
      .finally(() => setLoading(false));
  }, [filter, toast]);
  useEffect(load, [load]);

  async function setStatus(d, status) {
    try {
      await modApi.patch(`ai/knowledge/${d.id}/status`, { status });
      toast.success(status === 'approved' ? 'Approved: the AI can use it now' : 'Status changed');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  }
  async function runImport() {
    setImporting(true);
    try {
      const out = await modApi.post('ai/knowledge/import', {});
      toast.success(out.message);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setImporting(false);
    }
  }

  const cols = [
    {
      key: 'title',
      header: 'Document',
      render: (d) => (
        <div className="max-w-xs">
          <div className="font-medium text-slate-900">{d.title}</div>
          <div className="line-clamp-1 text-xs text-slate-500">{d.preview}</div>
        </div>
      ),
    },
    { key: 'category', header: 'Type', render: (d) => <span className="capitalize">{d.category}</span> },
    { key: 'source', header: 'From', render: (d) => (d.source === 'manual' ? 'Written here' : d.source === 'faq' ? 'Old FAQ' : 'Policy page') },
    {
      key: 'status',
      header: 'Status',
      render: (d) => {
        const [l, t] = DOC_STATUS[d.status] ?? DOC_STATUS.draft;
        return <Badge tone={t}>{l}</Badge>;
      },
    },
    { key: 'updated_at', header: 'Updated', render: (d) => <span className="whitespace-nowrap text-xs">{d.updated_at}</span> },
    {
      key: 'actions',
      header: 'Action',
      render: (d) => (
        <div className="flex gap-1.5 whitespace-nowrap">
          <Button size="sm" variant="secondary" onClick={() => setEditing(d.id)}>
            Open
          </Button>
          {canManage && d.status !== 'approved' && (
            <Button size="sm" onClick={() => setStatus(d, 'approved')}>
              Approve
            </Button>
          )}
          {canManage && d.status === 'approved' && (
            <Button size="sm" variant="ghost" onClick={() => setStatus(d, 'archived')}>
              Archive
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-sky-200 bg-sky-50 p-3 text-sm text-sky-900">
        The AI answers questions about policies, FAQ and business guides <strong>only from approved documents</strong> here. Prices, stock and product details always come live from the product list, so you don&apos;t write them here.
        {!canManage && ' A manager approves what you write.'}
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-xs text-slate-600">
          Status
          <select value={filter.status} onChange={(e) => setFilter({ ...filter, status: e.target.value })} className={`${inputCls} mt-1 w-44`}>
            <option value="">All ({Object.values(data.counts).reduce((a, b) => a + b, 0)})</option>
            {Object.entries(DOC_STATUS).map(([k, [l]]) => (
              <option key={k} value={k}>
                {l.split(' —')[0]} ({data.counts[k] ?? 0})
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-slate-600">
          Type
          <select value={filter.category} onChange={(e) => setFilter({ ...filter, category: e.target.value })} className={`${inputCls} mt-1 w-36 capitalize`}>
            <option value="">All</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label className="text-xs text-slate-600">
          Search
          <input value={filter.q} onChange={(e) => setFilter({ ...filter, q: e.target.value })} placeholder="Title or text" className={`${inputCls} mt-1 w-56`} />
        </label>
        <div className="ml-auto flex gap-2">
          {canManage && (
            <Button variant="secondary" loading={importing} onClick={runImport} title="Copy the FAQ and policy pages in as drafts">
              Import FAQ &amp; policies
            </Button>
          )}
          <Button onClick={() => setEditing('new')}>Add document</Button>
        </div>
      </div>
      <Table columns={cols} rows={data.items} loading={loading} emptyMessage="No documents yet. Import the FAQ and policies, or add a document." />
      {editing && (
        <DocModal
          id={editing}
          canManage={canManage}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
      )}
    </div>
  );
}

function DocModal({ id, canManage, onClose, onSaved }) {
  const toast = useToast();
  const isNew = id === 'new';
  const [form, setForm] = useState(isNew ? { title: '', category: 'guide', content: '' } : null);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  useEffect(() => {
    if (!isNew) modApi.get(`ai/knowledge/${id}`).then(setForm).catch((err) => toast.error(err.message));
  }, [id, isNew, toast]);

  async function save(approve) {
    setSaving(true);
    setErrors({});
    try {
      const body = { title: form.title, category: form.category, content: form.content, ...(approve ? { status: 'approved' } : {}) };
      if (isNew) await api.post('/api/admin/ai/knowledge', body);
      else {
        await api.put(`/api/admin/ai/knowledge/${id}`, body);
        if (approve && form.status !== 'approved') await modApi.patch(`ai/knowledge/${id}/status`, { status: 'approved' });
      }
      toast.success(approve ? 'Saved and approved' : canManage ? 'Saved' : 'Saved as draft: a manager will approve it');
      onSaved();
    } catch (err) {
      setErrors(err.errors ?? {});
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={isNew ? 'Add knowledge document' : 'Knowledge document'}
      footer={
        form && (
          <>
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button variant={canManage ? 'secondary' : 'primary'} loading={saving} onClick={() => save(false)}>
              {canManage ? 'Save' : 'Save as draft'}
            </Button>
            {canManage && (
              <Button loading={saving} onClick={() => save(true)}>
                Save &amp; approve
              </Button>
            )}
          </>
        )
      }
    >
      {!form ? (
        <Loader />
      ) : (
        <div className="space-y-3">
          {!isNew && form.status === 'approved' && !canManage && (
            <p className="rounded-md bg-amber-50 p-2 text-xs text-amber-800">Saving changes sends this document back to draft until a manager approves it again.</p>
          )}
          <label className="block text-sm font-medium text-slate-700">
            Title
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={`${inputCls} mt-1`} maxLength={255} />
            {errors.title && <span className="text-xs text-red-600">{errors.title[0]}</span>}
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Type
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={`${inputCls} mt-1 capitalize`}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Text the AI may use
            <textarea value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} rows={14} className={`${inputCls} mt-1 font-mono text-xs`} />
            <span className="text-xs text-slate-500">
              Plain text. Write facts you are sure of (process, policy, timings, what is included). {Number(form.content?.length || 0).toLocaleString('en-IN')} characters.
            </span>
            {errors.content && <span className="block text-xs text-red-600">{errors.content[0]}</span>}
          </label>
        </div>
      )}
    </Modal>
  );
}

function Settings() {
  const toast = useToast();
  const { isType } = useAuth();
  const canManage = isType('1', '5');
  const [s, setS] = useState(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    modApi.get('ai/settings').then(setS).catch((err) => toast.error(err.message));
  }, [toast]);
  if (!s) return <Loader />;

  async function save(next) {
    setSaving(true);
    try {
      const r = await api.put('/api/admin/ai/settings', next);
      setS(r.data.data);
      toast.success(r.data.message);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  }
  const srv = s.server;
  return (
    <div className="max-w-3xl space-y-5">
      {!srv.configured || !srv.env_enabled ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          {!srv.configured ? 'The OpenAI key or model is not set on the server (OPENAI_API_KEY, OPENAI_MODEL in api/.env).' : 'AI is turned off on the server (AI_ENABLED=false in api/.env).'} Customers don&apos;t see the AI button until this is fixed.
        </div>
      ) : null}
      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="font-semibold text-slate-900">AI assistant</h3>
            <p className="text-sm text-slate-500">Emergency switch: turn off and the AI button disappears on the website and the app at once.</p>
          </div>
          <Button variant={s.enabled ? 'danger' : 'primary'} disabled={!canManage} loading={saving} onClick={() => save({ enabled: !s.enabled })}>
            {s.enabled ? 'Turn off' : 'Turn on'}
          </Button>
        </div>
        <ul className="mt-4 divide-y divide-slate-100 border-t border-slate-100">
          {Object.entries(s.features).map(([k, f]) => (
            <li key={k} className="flex items-center justify-between gap-4 py-3">
              <div>
                <div className="text-sm font-medium text-slate-800">{f.label}</div>
                <div className="text-xs text-slate-500">{f.login_required ? 'Only for logged-in customers (their own orders)' : 'For everyone'}</div>
              </div>
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" checked={f.on} disabled={!canManage || saving} onChange={(e) => save({ features: { [k]: e.target.checked } })} />
                {f.on ? 'On' : 'Off'}
              </label>
            </li>
          ))}
        </ul>
      </div>
      <NoticeForm value={s.notice} disabled={!canManage || saving} onSave={(notice) => save({ notice })} />
      <div className="rounded-lg border border-slate-200 bg-white p-4 text-sm">
        <h3 className="font-semibold text-slate-900">Server limits</h3>
        <p className="text-xs text-slate-500">Set in api/.env on the server.</p>
        <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2">
          <dt className="text-slate-500">Model</dt>
          <dd className="font-mono text-slate-800">{srv.model ?? '—'}</dd>
          <dt className="text-slate-500">Questions a day (guest / logged in)</dt>
          <dd className="text-slate-800">
            {srv.guest_daily_messages} / {srv.user_daily_messages}
          </dd>
          <dt className="text-slate-500">Monthly budget</dt>
          <dd className="text-slate-800">
            {usd(srv.monthly_budget_usd)} (used {usd(s.month_cost_usd)})
          </dd>
          <dt className="text-slate-500">Chats kept for</dt>
          <dd className="text-slate-800">{srv.log_retention_days} days</dd>
        </dl>
      </div>
      {!canManage && <p className="text-xs text-slate-500">Only a manager can change these settings.</p>}
    </div>
  );
}

function NoticeForm({ value, disabled, onSave }) {
  const [v, setV] = useState(value);
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <label className="block text-sm font-semibold text-slate-900">
        Notice under the chat
        <textarea value={v} onChange={(e) => setV(e.target.value)} rows={2} maxLength={300} disabled={disabled} placeholder="AI answers can be wrong. Prices, stock and orders come from our records; please confirm important details with our team." className={`${inputCls} mt-2 font-normal`} />
      </label>
      <div className="mt-2 flex items-center justify-between">
        <span className="text-xs text-slate-500">Empty = the default notice.</span>
        <Button size="sm" disabled={disabled || v === value} onClick={() => onSave(v)}>
          Save notice
        </Button>
      </div>
    </div>
  );
}
