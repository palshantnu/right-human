import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { adminApi } from '../api/admin';
import { Loader } from '../components/ui/Loader';
import { PageHeader } from '../components/ui/PageHeader';
import { useAuth } from '../context/AuthContext';
import { rupees } from '../utils/format';

/** Same seven boxes as the old dashboard (backend/total_data_boxes.blade.php); shown to the super admin. */
const CARDS = [
  { key: 'total_orders', label: 'Total Orders', to: '/orders' },
  { key: 'total_users', label: 'Total Customers' },
  { key: 'total_staff', label: 'Total Staff' },
  { key: 'total_manager', label: 'Total Manager' },
  { key: 'total_products', label: 'Total Products' },
  { key: 'total_sale', label: 'Total Sale', money: true },
  { key: 'today_sale', label: 'Today Sale', money: true },
];

export default function Dashboard() {
  const { session, isType } = useAuth();
  const isSuperAdmin = isType('1');
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isSuperAdmin) return;
    adminApi
      .dashboard()
      .then(setStats)
      .catch((err) => setError(err.message));
  }, [isSuperAdmin]);

  return (
    <div>
      <PageHeader title="Dashboard" subtitle={`Welcome back, ${session?.user?.name ?? ''}.`} />
      {!isSuperAdmin ? (
        <p className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">Use the menu on the left to open your sections.</p>
      ) : error ? (
        <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700">{error}</p>
      ) : !stats ? (
        <Loader />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {CARDS.map((card) => {
            const body = (
              <>
                <p className="text-sm font-medium text-slate-500">{card.label}</p>
                <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
                  {card.money ? rupees(Number(stats[card.key]).toLocaleString('en-IN')) : stats[card.key].toLocaleString('en-IN')}
                </p>
                {card.to ? <p className="mt-3 text-xs font-medium text-brand-600">More info →</p> : null}
              </>
            );
            const cls = 'block rounded-xl border border-slate-200 bg-white p-5 shadow-sm';
            return card.to ? (
              <Link key={card.key} to={card.to} className={`${cls} transition hover:border-brand-500 hover:shadow`}>
                {body}
              </Link>
            ) : (
              <div key={card.key} className={cls}>
                {body}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
