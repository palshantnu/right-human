import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../ui/Button';
import { NotificationBell } from './NotificationBell';

/** Top bar: order search (old navbar "search_order": phone / order number / track number) + logout. */
export function Topbar({ onMenuClick }) {
  const { session, logout, can, isType } = useAuth();
  const navigate = useNavigate();
  const [q, setQ] = useState('');

  async function handleLogout() {
    await logout();
    navigate('/login', { replace: true });
  }

  function search(e) {
    e.preventDefault();
    const term = q.trim();
    navigate(term ? `/orders?q=${encodeURIComponent(term)}` : '/orders');
  }

  return (
    <header className="no-print sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
      <button
        type="button"
        onClick={onMenuClick}
        className="rounded-md p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
        aria-label="Open menu"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M4 6h16M4 12h16M4 18h16" strokeLinecap="round" />
        </svg>
      </button>
      {can('order', 'possale') ? (
        <form onSubmit={search} role="search" className="flex min-w-0 max-w-md flex-1 items-center">
          <label htmlFor="order-search" className="sr-only">
            Search orders
          </label>
          <input
            id="order-search"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search order no., phone or track no."
            className="w-full rounded-l-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
          />
          <button type="submit" className="rounded-r-md border border-l-0 border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-600 hover:bg-slate-100">
            Search
          </button>
        </form>
      ) : null}
      <div className="ml-auto flex items-center gap-3">
        <NotificationBell />
        <span className="hidden text-sm text-slate-600 md:inline">{session?.user?.name}</span>
        {isType('1') ? (
          <Link to="/change-password" className="hidden text-sm text-slate-600 hover:text-brand-600 sm:inline">
            Change password
          </Link>
        ) : null}
        <Button variant="secondary" size="sm" onClick={handleLogout}>
          Logout
        </Button>
      </div>
    </header>
  );
}
