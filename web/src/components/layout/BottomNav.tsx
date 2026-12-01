'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon, type IconKey } from '@/components/icons/Icon';
import { cn } from '@/components/ui/cn';

const items: { href: string; label: string; icon: IconKey }[] = [
  { href: '/', label: 'Home', icon: 'home' },
  { href: '/products', label: 'Shop', icon: 'grid' },
  { href: '/find-your-business', label: 'Find Business', icon: 'target' },
  { href: '/cart', label: 'Cart', icon: 'cart' },
  { href: '/user/dashboard', label: 'Account', icon: 'user' },
];

/** Sticky mobile bottom navigation. Hidden on product pages (they have their own CTA bar). */
export function BottomNav() {
  const pathname = usePathname();
  if (pathname.startsWith('/product/show/') || pathname.startsWith('/product/checkout') || pathname.startsWith('/product/Directcheckout')) return null;

  return (
    <nav aria-label="Quick" className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] shadow-bar lg:hidden">
      <ul className="grid grid-cols-5">
        {items.map((item) => {
          const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn('flex h-16 flex-col items-center justify-center gap-1 text-[0.6875rem] font-semibold', active ? 'text-primary-700' : 'text-slate-500')}
              >
                <Icon name={item.icon} size={22} strokeWidth={active ? 2.2 : 1.75} />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
