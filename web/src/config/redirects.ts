/**
 * 301 redirects. The site keeps the OLD Laravel URLs (/product/show/{id}, /products/{type},
 * /category/{type}, /privacypolicy, /about-us …), so only aliases and retired paths are listed.
 * Relative imports only (this file is loaded by next.config).
 */
export type LegacyRedirect = { source: string; destination: string };

export const legacyRedirects: LegacyRedirect[] = [
  { source: '/about', destination: '/about-us' },
  { source: '/contact', destination: '/contact-us' },
  { source: '/faqs', destination: '/f-a-q-s' },
  { source: '/login', destination: '/user/login' },
  { source: '/account', destination: '/user/dashboard' },
  { source: '/dashboard', destination: '/' },
  { source: '/user/order', destination: '/user/dashboard?tab=orders' },
  { source: '/user/register', destination: '/user/login' },
  { source: '/user/verify', destination: '/user/login' },
  { source: '/product/payment', destination: '/product/checkout' },
  { source: '/product/Directpayment', destination: '/cart' },
  { source: '/privacy-policy-page', destination: '/privacypolicy' },
  { source: '/termsconditions', destination: '/termsconditionss' },
];
