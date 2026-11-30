'use client';

import Link from 'next/link';
import { useCallback, useState } from 'react';
import { Icon } from '@/components/icons/Icon';
import { Drawer } from '@/components/ui/Drawer';
import type { NavLink } from '@/types/content';

type Props = {
  nav: NavLink[];
  categories: { slug: string; name: string }[];
  whatsappHref: string;
  phone: { display: string; tel: string };
};

export function MobileMenu({ nav, categories, whatsappHref, phone }: Props) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="-ml-2 rounded-lg p-2 text-ink hover:bg-slate-100 lg:hidden"
        aria-label="Open menu"
        aria-expanded={open}
      >
        <Icon name="menu" size={24} />
      </button>
      <Drawer open={open} onClose={close} title="Menu">
        <nav aria-label="Mobile">
          <ul className="px-2 py-3">
            {nav.map((item) => (
              <li key={item.href}>
                <Link href={item.href} onClick={close} className="block rounded-lg px-3 py-3 font-semibold text-ink hover:bg-surface">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <p className="px-5 pt-2 text-caption font-bold uppercase tracking-wider text-slate-500">Shop by Business</p>
          <ul className="px-2 py-2">
            {categories.map((c) => (
              <li key={c.slug}>
                <Link
                  href={`/category/${c.slug}`}
                  onClick={close}
                  className="flex items-center justify-between rounded-lg px-3 py-2.5 text-small text-slate-700 hover:bg-surface"
                >
                  {c.name}
                  <Icon name="chevron-right" size={16} className="text-slate-400" />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="m-4 space-y-2 rounded-2xl bg-surface p-4">
          <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-small font-semibold text-whatsapp">
            <Icon name="whatsapp" /> Order on WhatsApp
          </a>
          <a href={`tel:${phone.tel}`} className="flex items-center gap-2 text-small text-slate-700">
            <Icon name="phone" /> {phone.display}
          </a>
        </div>
      </Drawer>
    </>
  );
}
