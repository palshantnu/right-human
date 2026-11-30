/**
 * 301 redirects from old righthuman.in (Laravel) URLs to the new routes.
 * Wired into next.config.ts → redirects(). Order matters: specific rules first.
 * Relative imports only (this file is loaded by next.config).
 */
import { categories } from '../data/categories';
import { products } from '../data/products';

export type LegacyRedirect = {
  source: string;
  destination: string;
};

const pageRedirects: LegacyRedirect[] = [
  { source: '/about-us', destination: '/about' },
  { source: '/contact-us', destination: '/contact' },
  { source: '/f-a-q-s', destination: '/faqs' },
  { source: '/privacypolicy', destination: '/privacy-policy' },
  { source: '/termsconditionss', destination: '/terms-and-conditions' },
  { source: '/termsconditions', destination: '/terms-and-conditions' },
  { source: '/refundpolicy', destination: '/refund-policy' },
  { source: '/shippingpolicy', destination: '/shipping-policy' },
  { source: '/cancellationpolicy', destination: '/cancellation-policy' },
  { source: '/user/login', destination: '/login' },
  { source: '/user/dashboard', destination: '/account' },
  { source: '/wishlist', destination: '/account' },
];

// /product/show/<id> → /product/<slug>
const productRedirects: LegacyRedirect[] = products
  .filter((p) => p.legacyId)
  .map((p) => ({ source: `/product/show/${p.legacyId}`, destination: `/product/${p.slug}` }));

// /products/<old-category-slug> → /category/<slug>
const categoryRedirects: LegacyRedirect[] = categories.flatMap((c) =>
  c.legacySlugs.map((legacy) => ({ source: `/products/${legacy}`, destination: `/category/${c.slug}` })),
);

// Old listing sections and anything not mapped yet
const fallbackRedirects: LegacyRedirect[] = [
  { source: '/products/today-deal', destination: '/products?sort=discount' },
  { source: '/products/:section(new-arrival|featured|best)', destination: '/products' },
  { source: '/products/:slug', destination: '/products' },
  { source: '/product/show/:id', destination: '/products' },
];

export const legacyRedirects: LegacyRedirect[] = [...pageRedirects, ...productRedirects, ...categoryRedirects, ...fallbackRedirects];
