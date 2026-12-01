import { useLocation } from 'react-router';
import { MENU } from '../config/menu';
import { PageHeader } from '../components/ui/PageHeader';

const flat = MENU.flatMap((item) => (item.children ? item.children : [item]));

/** Placeholder for old-panel sections that are not ported yet. */
export default function ComingSoon() {
  const { pathname } = useLocation();
  const item = flat.find((i) => i.to === pathname);
  return (
    <div>
      <PageHeader title={item?.label ?? 'Coming soon'} />
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <p className="text-base font-medium text-slate-800">This section is being moved from the old admin panel.</p>
        <p className="mt-2 text-sm text-slate-500">Until then, use the old panel for this work.</p>
      </div>
    </div>
  );
}
