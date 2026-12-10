import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { modApi } from '../../api/admin';
import { useAuth } from '../../context/AuthContext';

const KIND = {
  'new-order': ['🛒', 'bg-orange-100'],
  'new-ticket': ['🎫', 'bg-rose-100'],
  'new-customer': ['👤', 'bg-sky-100'],
  'new-review': ['⭐', 'bg-amber-100'],
  'new-partner': ['🤝', 'bg-emerald-100'],
  referral: ['🔗', 'bg-emerald-50'],
  order: ['📦', 'bg-orange-50'],
  product: ['🏷️', 'bg-emerald-50'],
  blog: ['📝', 'bg-fuchsia-50'],
  review: ['⭐', 'bg-amber-50'],
  staff: ['🧑‍💼', 'bg-violet-50'],
};

function ago(at) {
  // stored as "YYYY-MM-DD HH:MM:SS" in India time
  const t = new Date(`${String(at).replace(' ', 'T')}+05:30`).getTime();
  const s = Math.max(0, Math.round((Date.now() - t) / 1000));
  if (Number.isNaN(s)) return '';
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} hr ago`;
  return `${Math.floor(s / 86400)} d ago`;
}

/** Bell with the activity feed (admin changes + new orders, tickets, customers, reviews). Checks every minute. */
export function NotificationBell() {
  const { session } = useAuth();
  const navigate = useNavigate();
  const storeKey = `rh_admin_seen_${session?.user?.id ?? 'x'}`;
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(() => localStorage.getItem(storeKey) ?? '');
  const ref = useRef(null);

  const load = useCallback(() => {
    modApi
      .get('activities', { limit: 30 })
      .then((rows) => {
        setItems(rows);
        // first visit: everything already there counts as seen
        if (!localStorage.getItem(storeKey) && rows[0]) {
          localStorage.setItem(storeKey, rows[0].at);
          setSeen(rows[0].at);
        }
      })
      .catch(() => {});
  }, [storeKey]);

  useEffect(() => {
    load();
    const t = setInterval(load, 60_000);
    return () => clearInterval(t);
  }, [load]);

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false);
    const key = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', key);
    };
  }, [open]);

  const unread = items.filter((x) => String(x.at) > seen).length;
  const markRead = () => {
    if (!items[0]) return;
    localStorage.setItem(storeKey, items[0].at);
    setSeen(items[0].at);
  };

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          if (!open) load();
        }}
        className="relative rounded-full p-2 text-slate-600 hover:bg-slate-100"
        aria-label={unread ? `Notifications, ${unread} new` : 'Notifications'}
        aria-expanded={open}
      >
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 01-3.4 0" />
        </svg>
        {unread ? (
          <span className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold text-white">
            {unread > 99 ? '99+' : unread}
          </span>
        ) : null}
      </button>
      {open ? (
        <div className="absolute right-0 z-50 mt-2 w-[22rem] max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <p className="font-semibold text-slate-900">Notifications</p>
            {unread ? (
              <button type="button" onClick={markRead} className="text-xs font-medium text-brand-600 hover:underline">
                Mark all as read
              </button>
            ) : null}
          </div>
          <ul className="max-h-[26rem] divide-y divide-slate-100 overflow-y-auto">
            {items.length === 0 ? <li className="px-4 py-8 text-center text-sm text-slate-500">No activity yet.</li> : null}
            {items.map((x) => {
              const [emoji, bg] = KIND[x.kind] ?? ['🔔', 'bg-slate-100'];
              const isNew = String(x.at) > seen;
              return (
                <li key={x.key}>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      if (x.link) navigate(x.link);
                    }}
                    className={`flex w-full gap-3 px-4 py-3 text-left hover:bg-slate-50 ${isNew ? 'bg-brand-50/60' : ''}`}
                  >
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${bg}`} aria-hidden="true">
                      {emoji}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm text-slate-800">{x.title}</span>
                      <span className="mt-0.5 block text-xs text-slate-500">
                        {x.by ? `${x.by} · ` : ''}
                        {ago(x.at)}
                      </span>
                    </span>
                    {isNew ? <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-600" aria-label="new" /> : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
