'use client';

import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';
import { Icon } from '@/components/icons/Icon';
import { cn } from '@/components/ui/cn';
import type { MenuCategory } from '@/types/catalog';

/** Desktop "Shop by Business" dropdown: categories → their sections. */
export function ShopMenu({ categories }: { categories: MenuCategory[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button type="button" aria-expanded={open} aria-controls={menuId} onClick={() => setOpen((v) => !v)} className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-2 text-small font-semibold text-slate-700 hover:text-primary-700">
        Shop by Business
        <Icon name="chevron-down" size={16} className={cn('transition-transform', open && 'rotate-180')} />
      </button>
      <div id={menuId} hidden={!open} className="absolute top-full left-0 z-50 w-[680px] pt-2">
        <div className="grid max-h-[70vh] grid-cols-2 gap-x-4 gap-y-1 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-card-hover">
          {categories.map((c) => (
            <div key={c.id} className="col-span-2">
              <Link href={`/category/${c.slug}`} onClick={() => setOpen(false)} className="mb-1 block px-2 text-caption font-bold uppercase tracking-wider text-primary-700 hover:underline">
                {c.name}
              </Link>
              <ul className="grid grid-cols-2 gap-1">
                {c.sections.map((s) => (
                  <li key={s.id}>
                    <Link href={`/products/${s.slug}`} onClick={() => setOpen(false)} className="block rounded-lg px-2 py-1.5 text-small capitalize text-ink hover:bg-surface">
                      {s.name.toLowerCase()}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
