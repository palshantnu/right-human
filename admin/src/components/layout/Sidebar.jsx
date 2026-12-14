import { useMemo, useState } from 'react';
import { NavLink, useLocation } from 'react-router';
import { publicAsset } from '../../api/admin';
import { env } from '../../config/env';
import { visibleMenu } from '../../config/menu';
import { useAuth } from '../../context/AuthContext';

const ICONS = {
  dashboard: 'M3 12l2-2 7-7 7 7 2 2M5 10v10h5v-6h4v6h5V10',
  settings: 'M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.6 1.6 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.6 1.6 0 00-2.7 1.1V21a2 2 0 11-4 0v-.1a1.6 1.6 0 00-2.7-1.1l-.1.1a2 2 0 11-2.8-2.8l.1-.1A1.6 1.6 0 003 15H3a2 2 0 110-4h.1a1.6 1.6 0 001.1-2.7l-.1-.1a2 2 0 112.8-2.8l.1.1A1.6 1.6 0 009 4.6V3a2 2 0 114 0v.1a1.6 1.6 0 002.7 1.1l.1-.1a2 2 0 112.8 2.8l-.1.1a1.6 1.6 0 00-.3 1.8V9a1.6 1.6 0 001.5 1H21a2 2 0 110 4h-.1a1.6 1.6 0 00-1.5 1z',
  sections: 'M4 6h16M4 12h16M4 18h10',
  users: 'M17 20v-2a4 4 0 00-4-4H7a4 4 0 00-4 4v2M10 10a4 4 0 100-8 4 4 0 000 8zM21 20v-2a4 4 0 00-3-3.9M16 2.1a4 4 0 010 7.8',
  image: 'M4 5h16v14H4zM4 15l4-4 5 5M14 13l2-2 4 4M15 8.5a1 1 0 11-2 0 1 1 0 012 0',
  card: 'M3 6h18v12H3zM3 10h18',
  bell: 'M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 01-3.4 0',
  box: 'M21 8l-9-5-9 5 9 5 9-5zM3 8v8l9 5 9-5V8M12 13v8',
  cart: 'M3 3h2l2.4 12.2a2 2 0 002 1.8h8.2a2 2 0 002-1.6L21 8H6M9 21a1 1 0 100-2 1 1 0 000 2zM18 21a1 1 0 100-2 1 1 0 000 2z',
  ticket: 'M3 8a2 2 0 002-2h14a2 2 0 002 2v2a2 2 0 000 4v2a2 2 0 00-2 2H5a2 2 0 00-2-2v-2a2 2 0 000-4z',
  percent: 'M19 5L5 19M6.5 9a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM17.5 20a2.5 2.5 0 100-5 2.5 2.5 0 000 5z',
  pos: 'M4 4h16v10H4zM8 20h8M12 14v6',
  shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
  link: 'M10 13a5 5 0 007.5.5l3-3a5 5 0 00-7-7l-1.7 1.7M14 11a5 5 0 00-7.5-.5l-3 3a5 5 0 007 7l1.7-1.7',
  sparkles: 'M9.8 4.5l1.3 3.6 3.6 1.3-3.6 1.3-1.3 3.6-1.3-3.6L4.9 9.4l3.6-1.3 1.3-3.6zM17.5 13l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2z',
  x: 'M18 6L6 18M6 6l12 12',
  phone: 'M7 2h10a2 2 0 012 2v16a2 2 0 01-2 2H7a2 2 0 01-2-2V4a2 2 0 012-2zM11 18h2',
  star: 'M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z',
  pen: 'M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z',
};

function Icon({ name }) {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name] ?? ICONS.sections} />
    </svg>
  );
}

const linkClass = ({ isActive }) =>
  `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-300 hover:bg-white/5 hover:text-white'
  }`;

function SoonTag() {
  return <span className="ml-auto rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-400">soon</span>;
}

function Group({ item, onNavigate }) {
  const { pathname } = useLocation();
  const containsActive = item.children.some((c) => (c.end ? pathname === c.to : pathname.startsWith(c.to)));
  const [open, setOpen] = useState(containsActive);
  const expanded = open || containsActive;
  return (
    <li>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={expanded}
        className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
          containsActive ? 'text-white' : 'text-slate-300 hover:bg-white/5 hover:text-white'
        }`}
      >
        <Icon name={item.icon} />
        <span>{item.label}</span>
        <svg viewBox="0 0 20 20" className={`ml-auto h-4 w-4 transition-transform ${expanded ? 'rotate-90' : ''}`} fill="currentColor" aria-hidden="true">
          <path d="M7.3 4.3a1 1 0 011.4 0l5 5a1 1 0 010 1.4l-5 5a1 1 0 01-1.4-1.4L11.6 10 7.3 5.7a1 1 0 010-1.4z" />
        </svg>
      </button>
      {expanded ? (
        <ul className="mt-1 space-y-1 border-l border-white/10 pl-3 ml-5">
          {item.children.map((child) => (
            <li key={child.to}>
              <NavLink to={child.to} end={child.end} onClick={onNavigate} className={linkClass}>
                <span>{child.label}</span>
                {child.soon ? <SoonTag /> : null}
              </NavLink>
            </li>
          ))}
        </ul>
      ) : null}
    </li>
  );
}

export function Sidebar({ open, onClose }) {
  const auth = useAuth();
  const { session } = auth;
  const items = useMemo(() => visibleMenu(auth), [auth]);
  const site = session?.site;
  const logo = site?.logo ? publicAsset(`images/website/${site.logo}`) : null;

  return (
    <>
      {open ? <div className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden" onClick={onClose} aria-hidden="true" /> : null}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 transform flex-col bg-slate-900 text-slate-200 transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 shrink-0 items-center gap-3 border-b border-white/10 px-5">
          {logo ? <img src={logo} alt="" className="h-9 w-9 rounded-full bg-white object-contain p-0.5" /> : null}
          <span className="truncate text-base font-semibold text-white">{site?.site_name || env.appName}</span>
        </div>
        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-600 text-sm font-semibold text-white">
            {(session?.user?.name ?? '?').slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-white">{session?.user?.name}</p>
            <p className="text-xs text-slate-400">{{ 1: 'Super Admin', 4: 'Staff', 5: 'Manager' }[session?.user?.type] ?? 'Admin'}</p>
          </div>
        </div>
        <nav aria-label="Admin" className="flex-1 overflow-y-auto px-3 py-4">
          <ul className="space-y-1">
            {items.map((item) =>
              item.children ? (
                <Group key={item.label} item={item} onNavigate={onClose} />
              ) : (
                <li key={item.to}>
                  <NavLink to={item.to} end={item.end} onClick={onClose} className={linkClass}>
                    <Icon name={item.icon} />
                    <span>{item.label}</span>
                    {item.soon ? <SoonTag /> : null}
                  </NavLink>
                </li>
              ),
            )}
          </ul>
        </nav>
      </aside>
    </>
  );
}
