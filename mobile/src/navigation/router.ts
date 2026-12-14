/**
 * Small path-based router on top of React Navigation.
 *
 * Screens navigate with web-style paths ('/product/12', '/section/oil-mill', '/cart') or
 * { pathname, params } objects. Paths also come from the API (banner links) and from the login
 * redirect, so one place maps a path to a screen name + params and back.
 */
import { useRoute } from '@react-navigation/native';
import { createNavigationContainerRef, StackActions } from '@react-navigation/native';

export type TabName = 'Home' | 'Categories' | 'Videos' | 'Account';
export type StackName =
  | 'Tabs'
  | 'Login'
  | 'Search'
  | 'Cart'
  | 'Orders'
  | 'Checkout'
  | 'OrderSuccess'
  | 'Product'
  | 'Section'
  | 'List'
  | 'Wishlist'
  | 'Address'
  | 'Profile'
  | 'Support'
  | 'Consult'
  | 'Faqs'
  | 'Contact'
  | 'Page'
  | 'Web'
  | 'Ref'
  | 'Refer'
  | 'Ai'
  | 'PartnerJoin';

type Params = Record<string, string>;
// Every screen takes optional string params; the path table below is the source of truth.
export type RootParams = { [K in StackName]: Params | undefined };

export const navigationRef = createNavigationContainerRef<RootParams>();

/** Tab paths. '/' is Home. */
const TABS: Record<string, TabName> = {
  '': 'Home',
  categories: 'Categories',
  videos: 'Videos',
  account: 'Account',
};

/** Stack paths. ':x' marks the one path segment that becomes params.x */
const ROUTES: { path: string; name: StackName }[] = [
  { path: 'login', name: 'Login' },
  { path: 'search', name: 'Search' },
  { path: 'cart', name: 'Cart' },
  { path: 'orders', name: 'Orders' },
  { path: 'checkout', name: 'Checkout' },
  { path: 'order-success', name: 'OrderSuccess' },
  { path: 'product/:id', name: 'Product' },
  { path: 'section/:slug', name: 'Section' },
  { path: 'list/:kind', name: 'List' },
  { path: 'wishlist', name: 'Wishlist' },
  { path: 'address', name: 'Address' },
  { path: 'profile', name: 'Profile' },
  { path: 'support', name: 'Support' },
  { path: 'consult', name: 'Consult' },
  { path: 'faqs', name: 'Faqs' },
  { path: 'contact', name: 'Contact' },
  { path: 'page/:key', name: 'Page' },
  { path: 'web', name: 'Web' },
  { path: 'r/:code', name: 'Ref' },
  { path: 'refer', name: 'Refer' },
  { path: 'ai', name: 'Ai' },
  { path: 'partner/join/:code', name: 'PartnerJoin' },
];

/**
 * Linking config for righthuman:// deep links (same paths as in-app navigation), plus the website's
 * product links (https://righthuman.in/product/show/{variant id}/{staff id?}) that the old app opened.
 */
export const linkingScreens = {
  Tabs: { screens: Object.fromEntries(Object.entries(TABS).map(([p, n]) => [n, p])) },
  ...Object.fromEntries(ROUTES.map((r) => [r.name, r.path])),
  Product: { path: 'product/:id', alias: ['product/show/:id/:staff?'] },
};

export type Href = string | { pathname: string; params?: Record<string, string | number | undefined> };

type Target = { name: StackName; params?: Params; tab?: TabName };

function resolve(href: Href): Target | null {
  const raw = typeof href === 'string' ? href : href.pathname;
  const [pathPart, query] = raw.split('?');
  const params: Params = {};
  if (query) new URLSearchParams(query).forEach((v, k) => (params[k] = v));
  if (typeof href !== 'string' && href.params) {
    for (const [k, v] of Object.entries(href.params)) if (v !== undefined) params[k] = String(v);
  }
  const segs = pathPart.replace(/^\/+|\/+$/g, '').split('/');
  const path = segs.join('/');

  if (path in TABS) return { name: 'Tabs', tab: TABS[path], params };
  for (const r of ROUTES) {
    const rs = r.path.split('/');
    if (rs.length !== segs.length) continue;
    const p: Params = { ...params };
    let ok = true;
    rs.forEach((s, i) => {
      if (!s.startsWith(':')) ok = ok && s === segs[i];
      // '/section/[slug]' + params.slug (older call style) keeps the param as given.
      else if (segs[i] !== `[${s.slice(1)}]`) p[s.slice(1)] = decodeURIComponent(segs[i]);
    });
    if (ok) return { name: r.name, params: p };
  }
  return null;
}

function toPath(name: string, params?: Params): string {
  const tabPath = Object.entries(TABS).find(([, n]) => n === name)?.[0];
  if (tabPath !== undefined) return `/${tabPath}`;
  const r = ROUTES.find((x) => x.name === name);
  if (!r) return '/';
  const rest = { ...(params ?? {}) };
  const path = r.path.replace(/:(\w+)/g, (_, k: string) => {
    const v = rest[k] ?? '';
    delete rest[k];
    return encodeURIComponent(v);
  });
  const q = new URLSearchParams(rest).toString();
  return `/${path}${q ? `?${q}` : ''}`;
}

function run(href: Href, kind: 'push' | 'navigate' | 'replace' | 'popTo') {
  const t = resolve(href);
  if (!t || !navigationRef.isReady()) return;
  if (t.tab) {
    const p = { screen: t.tab, params: t.params } as unknown as Params;
    if (kind === 'replace') navigationRef.dispatch(StackActions.replace('Tabs', p));
    else if (kind === 'popTo') navigationRef.dispatch(StackActions.popTo('Tabs', p));
    else navigationRef.navigate('Tabs', p);
    return;
  }
  if (kind === 'navigate') navigationRef.navigate(t.name, t.params);
  else if (kind === 'push') navigationRef.dispatch(StackActions.push(t.name, t.params));
  else if (kind === 'replace') navigationRef.dispatch(StackActions.replace(t.name, t.params));
  else navigationRef.dispatch(StackActions.popTo(t.name, t.params));
}

export const router = {
  /** Open a new screen on top. */
  push: (href: Href) => run(href, 'push'),
  /** Go to a screen, reusing it if it is already in the stack (tabs switch). */
  navigate: (href: Href) => run(href, 'navigate'),
  /** Swap the current screen. */
  replace: (href: Href) => run(href, 'replace'),
  /** Close screens back to an earlier one (e.g. back to Home after an order). */
  dismissTo: (href: Href) => run(href, 'popTo'),
  back: () => {
    if (navigationRef.isReady() && navigationRef.canGoBack()) navigationRef.goBack();
  },
  canGoBack: () => navigationRef.isReady() && navigationRef.canGoBack(),
  /** Path of the screen on top, e.g. '/product/12' (used as the login redirect). */
  currentPath: (): string => {
    if (!navigationRef.isReady()) return '/';
    const r = navigationRef.getCurrentRoute();
    return r ? toPath(r.name, r.params as Params | undefined) : '/';
  },
};

/** Params of the current screen (all values are strings, like URL query params). */
export function useParams<T extends Record<string, string | undefined>>(): T {
  return (useRoute().params ?? {}) as T;
}
