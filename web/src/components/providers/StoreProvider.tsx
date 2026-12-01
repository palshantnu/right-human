'use client';

/**
 * Session + cart + wishlist state for the whole site.
 * Header badge, product buttons, cart and checkout pages all read from here.
 */
import { usePathname, useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { authStorage, staffRef, type SessionUser } from '@/lib/auth-client';
import { loginUrl, webApi } from '@/lib/client-api';

export type CartItem = {
  id: number;
  product_id: number;
  variant_id: number;
  name: string;
  variant_name: string | null;
  image: string | null;
  quantity: number;
  price: number;
  mrp: number;
  total: number;
  stock: number;
  advance_amount: number;
  shipping: number;
};
export type Cart = { items: CartItem[]; count: number; subtotal: number; shipping: number; total: number; advance: number };
export type WishItem = { id: number; product_id: number; variant_id: number; name: string; variant_name: string | null; image: string | null; price: number; mrp: number; stock: number };

type Store = {
  ready: boolean;
  user: SessionUser | null;
  loggedIn: boolean;
  login: (token: string, user: SessionUser) => void;
  logout: () => void;
  setUser: (user: SessionUser) => void;
  cart: Cart | null;
  wishlist: WishItem[];
  refreshCart: () => Promise<void>;
  addToCart: (variantId: number) => Promise<void>;
  changeQty: (variantId: number, action: 'inc' | 'dec') => Promise<void>;
  removeFromCart: (variantId: number) => Promise<void>;
  inWishlist: (variantId: number) => boolean;
  toggleWishlist: (variantId: number) => Promise<void>;
  requireLogin: () => boolean;
  notice: { type: 'success' | 'error'; text: string } | null;
  notify: (type: 'success' | 'error', text: string) => void;
};

const StoreContext = createContext<Store | null>(null);
const EMPTY_CART: Cart = { items: [], count: 0, subtotal: 0, shipping: 0, total: 0, advance: 0 };

export function StoreProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [ready, setReady] = useState(false);
  const [user, setUserState] = useState<SessionUser | null>(null);
  const [cart, setCart] = useState<Cart | null>(null);
  const [wishlist, setWishlist] = useState<WishItem[]>([]);
  const [notice, setNotice] = useState<Store['notice']>(null);

  const notify = useCallback((type: 'success' | 'error', text: string) => {
    setNotice({ type, text });
    window.setTimeout(() => setNotice(null), 3500);
  }, []);

  const loadUserData = useCallback(async () => {
    try {
      const [c, w] = await Promise.all([webApi<Cart>('/cart'), webApi<WishItem[]>('/wishlist')]);
      setCart(c);
      setWishlist(w);
    } catch {
      /* 401 handled by webApi */
    }
  }, []);

  useEffect(() => {
    const token = authStorage.get();
    setUserState(token ? authStorage.getUser() : null);
    setReady(true);
    if (token) loadUserData();
    const onExpired = () => {
      setUserState(null);
      setCart(null);
      setWishlist([]);
    };
    window.addEventListener('rh-auth-expired', onExpired);
    return () => window.removeEventListener('rh-auth-expired', onExpired);
  }, [loadUserData]);

  const login = useCallback(
    (token: string, u: SessionUser) => {
      authStorage.set(token, u);
      setUserState(u);
      loadUserData();
    },
    [loadUserData],
  );
  const logout = useCallback(() => {
    authStorage.clear();
    setUserState(null);
    setCart(null);
    setWishlist([]);
    router.push('/');
  }, [router]);
  const setUser = useCallback((u: SessionUser) => {
    authStorage.setUser(u);
    setUserState(u);
  }, []);

  const requireLogin = useCallback(() => {
    if (authStorage.get()) return true;
    router.push(loginUrl(pathname));
    return false;
  }, [router, pathname]);

  const refreshCart = useCallback(async () => setCart(await webApi<Cart>('/cart')), []);

  const run = useCallback(
    async (fn: () => Promise<void>, ok?: string) => {
      try {
        await fn();
        if (ok) notify('success', ok);
      } catch (err) {
        notify('error', (err as Error).message || 'Something went wrong');
      }
    },
    [notify],
  );

  const addToCart = useCallback(
    (variantId: number) =>
      requireLogin()
        ? run(async () => setCart(await webApi<Cart>('/cart', { method: 'POST', body: { variant_id: variantId, staff_id: staffRef.get() ?? undefined } })), 'Added to cart')
        : Promise.resolve(),
    [requireLogin, run],
  );
  const changeQty = useCallback(
    (variantId: number, action: 'inc' | 'dec') => run(async () => setCart(await webApi<Cart>(`/cart/${variantId}`, { method: 'PATCH', body: { action } }))),
    [run],
  );
  const removeFromCart = useCallback(
    (variantId: number) => run(async () => setCart(await webApi<Cart>(`/cart/${variantId}`, { method: 'DELETE' })), 'Removed from cart'),
    [run],
  );
  const inWishlist = useCallback((variantId: number) => wishlist.some((w) => w.variant_id === variantId), [wishlist]);
  const toggleWishlist = useCallback(
    (variantId: number) => {
      if (!requireLogin()) return Promise.resolve();
      const has = wishlist.some((w) => w.variant_id === variantId);
      return run(
        async () =>
          setWishlist(
            has
              ? await webApi<WishItem[]>(`/wishlist/${variantId}`, { method: 'DELETE' })
              : await webApi<WishItem[]>('/wishlist', { method: 'POST', body: { variant_id: variantId } }),
          ),
        has ? 'Removed from wishlist' : 'Added to wishlist',
      );
    },
    [requireLogin, run, wishlist],
  );

  const value = useMemo<Store>(
    () => ({
      ready, user, loggedIn: Boolean(user), login, logout, setUser,
      cart: cart ?? (user ? null : EMPTY_CART), wishlist, refreshCart, addToCart, changeQty, removeFromCart,
      inWishlist, toggleWishlist, requireLogin, notice, notify,
    }),
    [ready, user, login, logout, setUser, cart, wishlist, refreshCart, addToCart, changeQty, removeFromCart, inWishlist, toggleWishlist, requireLogin, notice, notify],
  );

  return (
    <StoreContext.Provider value={value}>
      {children}
      {notice ? (
        <div
          role={notice.type === 'error' ? 'alert' : 'status'}
          className={`fixed top-20 left-1/2 z-[90] -translate-x-1/2 rounded-xl px-4 py-2.5 text-small font-semibold shadow-card-hover ${
            notice.type === 'error' ? 'bg-red-600 text-white' : 'bg-ink text-white'
          }`}
        >
          {notice.text}
        </div>
      ) : null}
    </StoreContext.Provider>
  );
}

export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside <StoreProvider>');
  return ctx;
}
