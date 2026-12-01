import Link from 'next/link';
import { cn } from '@/components/ui/cn';
import { SPECIAL_LISTS } from '@/lib/catalog';
import type { Section } from '@/types/catalog';

/** Chips: special lists + every section (old /products/{type} URLs). */
export function CategoryChips({ sections, active }: { sections: Section[]; active: string }) {
  const chips = [
    { slug: 'all', label: 'All', href: '/products' },
    ...Object.entries(SPECIAL_LISTS).map(([slug, label]) => ({ slug, label, href: `/products/${slug}` })),
    ...sections.map((s) => ({ slug: s.slug, label: s.name, href: `/products/${s.slug}` })),
  ];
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
                  'inline-flex h-9 items-center rounded-full border px-4 text-small font-semibold capitalize transition-colors',
                  isActive ? 'border-primary-700 bg-primary-700 text-white' : 'border-slate-300 bg-white text-slate-700 hover:border-primary-600 hover:text-primary-700',
                )}
              >
                {chip.label.toLowerCase()}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
