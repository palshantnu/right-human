import path from 'node:path';
import type { NextConfig } from 'next';
import { legacyRedirects } from './src/config/redirects';
import { envBool, envList } from './src/config/env-helpers';

const allowIndexing = envBool(process.env.ALLOW_INDEXING, false);
const trailingSlash = envBool(process.env.TRAILING_SLASH, false);
const isProduction = process.env.NODE_ENV === 'production';

// Monorepo root: lets standalone tracing and Turbopack resolve the hoisted node_modules.
const monorepoRoot = path.join(__dirname, '..');

/** next/image may load /storage/** and /public/** (old Laravel assets) from the API and the site itself. */
type RemotePattern = NonNullable<NonNullable<NextConfig['images']>['remotePatterns']>[number];
function remotePatterns(): RemotePattern[] {
  const origins = [
    process.env.NEXT_PUBLIC_API_URL,
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.NEXT_PUBLIC_ASSET_URL,
    ...envList(process.env.IMAGE_REMOTE_ORIGINS),
  ].filter(Boolean) as string[];

  const patterns = new Map<string, RemotePattern>();
  for (const origin of origins) {
    try {
      const url = new URL(origin);
      const extra = envList(process.env.IMAGE_REMOTE_ORIGINS).includes(origin);
      for (const pathname of extra ? ['/**'] : ['/storage/**', '/public/**']) {
        patterns.set(url.origin + pathname, {
          protocol: url.protocol.replace(':', '') as 'http' | 'https',
          hostname: url.hostname,
          port: url.port,
          pathname,
        });
      }
    } catch {
      // ignore malformed env values
    }
  }
  return [...patterns.values()];
}

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
];

const nextConfig: NextConfig = {
  output: 'standalone',
  outputFileTracingRoot: monorepoRoot,
  turbopack: { root: monorepoRoot },
  reactStrictMode: true,
  poweredByHeader: false,
  trailingSlash,

  images: {
    remotePatterns: remotePatterns(),
    formats: ['image/avif', 'image/webp'],
    // Dev only: allow optimizing images served by the API on localhost.
    dangerouslyAllowLocalIP: !isProduction,
  },

  async redirects() {
    return legacyRedirects.map(({ source, destination }) => ({ source, destination, statusCode: 301 as const }));
  },

  async headers() {
    const headers = [...securityHeaders];
    // Staging: belt-and-braces with the <meta name="robots"> tag and robots.txt.
    if (!allowIndexing) headers.push({ key: 'X-Robots-Tag', value: 'noindex, nofollow' });
    return [{ source: '/:path*', headers }];
  },
};

export default nextConfig;
