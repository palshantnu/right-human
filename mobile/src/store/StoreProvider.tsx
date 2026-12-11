/**
 * Session + cart + wishlist for the whole app. Cart and wishlist live on the server
 * (cartData / wishlistData), exactly like the old app; this keeps a copy for badges and buttons.
 */
import { router } from '../navigation/router';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Animated, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as api from '../lib/api';
import { authStorage } from '../lib/auth-storage';
import type { Cart, Product, SessionUser } from '../lib/types';
import { colors, radius } from '../theme';

type Ids = { product_id: number; variant_id: number };
type Notice = { type: 'success' | 'error'; text: string } | null;

type Store = {
  ready: boolean;
  user: SessionUser | null;
  userId: number | null;
  login: (user: SessionUser) => Promise<void>;
  logout: () => Promise<void>;
  setUser: (user: SessionUser) => void;
  cart: Cart;
  wishlist: Product[];
  refreshCart: () => Promise<void>;
  refreshWishlist: () => Promise<void>;
  addToCart: (p: Ids) => Promise<boolean>;
  changeQty: (p: Ids, action: 'inc' | 'dec') => Promise<void>;
  removeFromCart: (p: Ids) => Promise<void>;
  inWishlist: (variantId: number) => boolean;
  toggleWishlist: (p: Ids) => Promise<void>;
  /** true when logged in; otherwise opens the login screen and returns false */
  requireLogin: () => boolean;
  notify: (type: 'success' | 'error', text: string) => void;
};

const StoreContext = createContext<Store | null>(null);
const EMPTY_CART: Cart = { items: [], count: 0, subtotal: 0, shipping: 0, total: 0, advance: 0 };
const msg = (err: unknown) => (err instanceof Error ? err.message : 'Something went wrong');

export function StoreProvider({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const [ready, setReady] = useState(false);
  const [user, setUserState] = useState<SessionUser | null>(null);
  const [cart, setCart] = useState<Cart>(EMPTY_CART);
  const [wishlist, setWishlist] = useState<Product[]>([]);
  const [notice, setNotice] = useState<Notice>(null);
  const fade = useRef(new Animated.Value(0)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const userId = user?.user_id ?? null;

  const notify = useCallback(
    (type: 'success' | 'error', text: string) => {
      setNotice({ type, text });
      Animated.timing(fade, { toValue: 1, duration: 150, useNativeDriver: true }).start();
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        Animated.timing(fade, { toValue: 0, duration: 200, useNativeDriver: true }).start(() => setNotice(null));
      }, 2600);
    },
    [fade],
  );

  const loadUserData = useCallback(async (id: number) => {
    const [c, w] = await Promise.allSettled([api.getCart(id), api.getWishlist(id)]);
    if (c.status === 'fulfilled') setCart(c.value);
    if (w.status === 'fulfilled') setWishlist(w.value);
  }, []);

  useEffect(() => {
    authStorage.load().then((u) => {
      setUserState(u);
      setReady(true);
      if (u) loadUserData(u.user_id);
    });
  }, [loadUserData]);

  const login = useCallback(
    async (u: SessionUser) => {
      await authStorage.save(u);
      setUserState(u);
      await loadUserData(u.user_id);
    },
    [loadUserData],
  );

  const logout = useCallback(async () => {
    await authStorage.clear();
    setUserState(null);
    setCart(EMPTY_CART);
    setWishlist([]);
  }, []);

  // keeps the login token when a screen saves an updated profile without it
  const setUser = useCallback((u: SessionUser) => {
    setUserState((prev) => {
      const next = { ...u, token: u.token ?? prev?.token ?? null };
      authStorage.save(next);
      return next;
    });
  }, []);

  const requireLogin = useCallback(() => {
    if (userId) return true;
    router.push({ pathname: '/login', params: { redirect: router.currentPath() } });
    return false;
  }, [userId]);

  const refreshCart = useCallback(async () => {
    if (userId) setCart(await api.getCart(userId));
  }, [userId]);
  const refreshWishlist = useCallback(async () => {
    if (userId) setWishlist(await api.getWishlist(userId));
  }, [userId]);

  const addToCart = useCallback(
    async (p: Ids) => {
      if (!requireLogin() || !userId) return false;
      try {
        await api.addToCart(userId, p, await authStorage.getStaff());
        await refreshCart();
        notify('success', 'Added to cart');
        return true;
      } catch (err) {
        notify('error', msg(err));
        return false;
      }
    },
    [requireLogin, userId, refreshCart, notify],
  );

  const changeQty = useCallback(
    async (p: Ids, action: 'inc' | 'dec') => {
      if (!userId) return;
      try {
        const item = cart.items.find((i) => i.variant_id === p.variant_id);
        if (action === 'dec' && item && item.quantity <= 1) await api.removeFromCart(userId, p);
        else if (action === 'inc') await api.addQty(userId, p);
        else await api.removeQty(userId, p);
        await refreshCart();
      } catch (err) {
        notify('error', msg(err));
      }
    },
    [userId, cart.items, refreshCart, notify],
  );

  const removeFromCart = useCallback(
    async (p: Ids) => {
      if (!userId) return;
      try {
        await api.removeFromCart(userId, p);
        await refreshCart();
        notify('success', 'Removed from cart');
      } catch (err) {
        notify('error', msg(err));
      }
    },
    [userId, refreshCart, notify],
  );

  const inWishlist = useCallback((variantId: number) => wishlist.some((w) => w.variant_id === variantId), [wishlist]);

  const toggleWishlist = useCallback(
    async (p: Ids) => {
      if (!requireLogin() || !userId) return;
      const has = wishlist.some((w) => w.variant_id === p.variant_id);
      try {
        if (has) await api.removeFromWishlist(userId, p);
        else await api.addToWishlist(userId, p);
        await refreshWishlist();
        notify('success', has ? 'Removed from wishlist' : 'Saved to wishlist');
      } catch (err) {
        notify('error', msg(err));
      }
    },
    [requireLogin, userId, wishlist, refreshWishlist, notify],
  );

  const value = useMemo<Store>(
    () => ({
      ready, user, userId, login, logout, setUser, cart, wishlist, refreshCart, refreshWishlist,
      addToCart, changeQty, removeFromCart, inWishlist, toggleWishlist, requireLogin, notify,
    }),
    [ready, user, userId, login, logout, setUser, cart, wishlist, refreshCart, refreshWishlist, addToCart, changeQty, removeFromCart, inWishlist, toggleWishlist, requireLogin, notify],
  );

  return (
    <StoreContext.Provider value={value}>
      {/* wait for the saved login so screens never flash a logged-out state */}
      {ready ? children : null}
      {notice ? (
        <Animated.View
          pointerEvents="none"
          accessibilityLiveRegion="polite"
          style={[styles.toast, { top: insets.top + 12, opacity: fade, backgroundColor: notice.type === 'error' ? colors.danger : colors.ink }]}
        >
          <Text style={styles.toastText}>{notice.text}</Text>
        </Animated.View>
      ) : null}
    </StoreContext.Provider>
  );
}

export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside <StoreProvider>');
  return ctx;
}

const styles = StyleSheet.create({
  toast: { position: 'absolute', alignSelf: 'center', maxWidth: '90%', borderRadius: radius.md, paddingHorizontal: 16, paddingVertical: 10, zIndex: 100 },
  toastText: { color: colors.white, fontWeight: '600', fontSize: 14, textAlign: 'center' },
});
