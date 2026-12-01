'use client';

import Link from 'next/link';
import { Icon } from '@/components/icons/Icon';
import { useStore } from '@/components/providers/StoreProvider';

export function CartBadge({ className }: { className?: string }) {
  const { cart } = useStore();
  const count = cart?.count ?? 0;
  return (
    <Link href="/cart" className={className} aria-label={`Cart, ${count} items`}>
      <Icon name="cart" size={22} />
      {count > 0 ? (
        <span className="absolute top-1 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent-700 px-1 text-[0.625rem] font-bold text-white" aria-hidden="true">
          {count > 99 ? '99+' : count}
        </span>
      ) : null}
    </Link>
  );
}

export function AccountLink({ className }: { className?: string }) {
  const { loggedIn } = useStore();
  return (
    <Link href={loggedIn ? '/user/dashboard' : '/user/login'} className={className} aria-label={loggedIn ? 'My account' : 'Login'}>
      <Icon name="user" size={22} />
    </Link>
  );
}
