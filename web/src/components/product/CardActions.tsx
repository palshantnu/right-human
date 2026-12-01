'use client';

import { Icon } from '@/components/icons/Icon';
import { useStore } from '@/components/providers/StoreProvider';
import { cn } from '@/components/ui/cn';

export function WishlistButton({ variantId, name, className }: { variantId: number; name: string; className?: string }) {
  const { inWishlist, toggleWishlist } = useStore();
  const active = inWishlist(variantId);
  return (
    <button
      type="button"
      onClick={() => toggleWishlist(variantId)}
      aria-pressed={active}
      aria-label={active ? `Remove ${name} from wishlist` : `Add ${name} to wishlist`}
      className={cn('flex h-9 w-9 items-center justify-center rounded-full bg-white/90 shadow-sm transition hover:text-accent-700', active ? 'text-accent-700' : 'text-slate-600', className)}
    >
      <Icon name="heart" size={18} filled={active} />
    </button>
  );
}

export function AddButton({ variantId, name, disabled }: { variantId: number; name: string; disabled?: boolean }) {
  const { addToCart } = useStore();
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => addToCart(variantId)}
      className="relative z-10 shrink-0 rounded-lg border border-primary-700 px-3 py-1.5 text-caption font-bold text-primary-700 hover:bg-primary-50 disabled:cursor-not-allowed disabled:border-slate-300 disabled:text-slate-400"
      aria-label={`Add ${name} to cart`}
    >
      {disabled ? 'SOLD OUT' : 'ADD'}
    </button>
  );
}
