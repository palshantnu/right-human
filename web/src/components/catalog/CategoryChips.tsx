import Link from 'next/link';
import { cn } from '@/components/ui/cn';
import type { Category } from '@/types/catalog';

/** Horizontally scrolling category chips; `active` = current category slug or 'all'. */
export function CategoryChips({ categories, active }: { categories: Category[]; active: string }) {
  const chips = [{ slug: 'all', label: 'All', href: '/products' }, ...categories.map((c) => ({ slug: c.slug, label: c.shortName, href: `/category/${c.slug}` }))];
  return (
    <nav aria-label="Categories">
      <ul className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0">
        {chips.map((chip) => {
          const isActive = chip.slug === active;
          return (
            <li key={chip.slug} className="shrink-0">
              <Link
                href={chip.href}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'inline-flex h-9 items-center rounded-full border px-4 text-small font-semibold transition-colors',
                  isActive ? 'border-primary-700 bg-primary-700 text-white' : 'border-slate-300 bg-white text-slate-700 hover:border-primary-600 hover:text-primary-700',
                )}
              >
                {chip.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
