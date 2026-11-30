import { useAuth } from '../context/AuthContext';

const stats = [
  { label: 'Total users', value: '—' },
  { label: 'New this week', value: '—' },
  { label: 'Active today', value: '—' },
  { label: 'Pending items', value: '—' },
];

export default function Dashboard() {
  const { user } = useAuth();
  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
      <p className="mt-1 text-sm text-slate-600">Welcome back, {user?.name}.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">{stat.label}</p>
            <p className="mt-2 text-3xl font-semibold text-slate-900">{stat.value}</p>
          </div>
        ))}
      </div>
      <p className="mt-6 text-xs text-slate-500">Placeholder cards: connect them to stats endpoints when they exist.</p>
    </div>
  );
}
