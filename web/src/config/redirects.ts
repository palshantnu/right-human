/**
 * 301 redirects from old Laravel URLs that changed in the new site.
 * Wired into next.config.ts → redirects(). Uses Next.js path syntax:
 *   { source: '/blog-details/:slug', destination: '/blog/:slug' }
 *   { source: '/pages/about-us', destination: '/about' }
 *   { source: '/old-section/:path*', destination: '/new-section/:path*' }
 * Only add URLs that really changed: unchanged URLs need no entry.
 */
export type LegacyRedirect = {
  source: string;
  destination: string;
};

export const legacyRedirects: LegacyRedirect[] = [
  // { source: '/about-us', destination: '/about' },
];
