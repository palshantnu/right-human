'use client';

import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';
import { Icon } from '@/components/icons/Icon';
import { cn } from '@/components/ui/cn';

type MenuCategory = { slug: string; name: string; description: string };

/** Desktop "Shop by Business" dropdown (click/hover, Escape and outside click close). */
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
      <button
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-small font-semibold text-slate-700 hover:text-primary-700"
      >
        Shop by Business
        <Icon name="chevron-down" size={16} className={cn('transition-transform', open && 'rotate-180')} />
      </button>
      <div
        id={menuId}
        hidden={!open}
        className="absolute top-full left-0 z-50 w-[640px] pt-2"
      >
        <ul className="grid grid-cols-2 gap-1 rounded-2xl border border-slate-200 bg-white p-3 shadow-card-hover">
          {categories.map((c) => (
            <li key={c.slug}>
              <Link
                href={`/category/${c.slug}`}
                onClick={() => setOpen(false)}
                className="block rounded-xl p-3 hover:bg-surface"
              >
                <span className="block text-small font-semibold text-ink">{c.name}</span>
                <span className="mt-0.5 line-clamp-2 block text-caption text-slate-500">{c.description}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
