const tones = {
  slate: 'bg-slate-100 text-slate-700 ring-slate-200',
  blue: 'bg-sky-50 text-sky-700 ring-sky-200',
  amber: 'bg-amber-50 text-amber-800 ring-amber-200',
  indigo: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  red: 'bg-red-50 text-red-700 ring-red-200',
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
};

export function Badge({ tone = 'slate', children }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${tones[tone]}`}>{children}</span>;
}

/** Order list status (orders.u_order_status) — same words as the old list page. */
export const ORDER_STATUS = {
  0: { label: 'Pending', tone: 'slate' },
  1: { label: 'Processing', tone: 'blue' },
  2: { label: 'On Delivery', tone: 'amber' },
  3: { label: 'Dispatch', tone: 'indigo' },
  4: { label: 'Declined', tone: 'red' },
  5: { label: 'Completed', tone: 'green' },
};

export function OrderStatusBadge({ status }) {
  const s = ORDER_STATUS[status];
  return s ? <Badge tone={s.tone}>{s.label}</Badge> : <Badge>—</Badge>;
}
