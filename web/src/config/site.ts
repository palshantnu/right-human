/**
 * Site-wide settings. Every URL / switch comes from the environment.
 * NEXT_PUBLIC_* values are inlined at build time; the rest are read on the server.
 */
import { envBool, envList, stripTrailingSlash } from './env-helpers';

const DEFAULT_DESCRIPTION =
  'Right Human — trusted products and services, built around people. Explore what we do and get in touch.';

export const siteConfig = {
  name: 'Right Human',
  description: process.env.NEXT_PUBLIC_SITE_DESCRIPTION || DEFAULT_DESCRIPTION,
  url: stripTrailingSlash(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  apiUrl: stripTrailingSlash(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'),
  locale: 'en_IN',
  language: 'en',
  themeColor: '#0f766e',
  twitterHandle: process.env.NEXT_PUBLIC_TWITTER_HANDLE || undefined,
  socialLinks: envList(process.env.NEXT_PUBLIC_SOCIAL_LINKS),
  contactEmail: process.env.NEXT_PUBLIC_CONTACT_EMAIL || undefined,
  contactPhone: process.env.NEXT_PUBLIC_CONTACT_PHONE || undefined,

  /** Server-only switches */
  allowIndexing: envBool(process.env.ALLOW_INDEXING, false),
  revalidateSeconds: Number.parseInt(process.env.REVALIDATE_SECONDS ?? '', 10) || 300,
  trailingSlash: envBool(process.env.TRAILING_SLASH, false),
  googleSiteVerification: process.env.GOOGLE_SITE_VERIFICATION || undefined,
} as const;

/** Main navigation (also the static part of the sitemap). */
export const mainNav = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About' },
  { href: '/blog', label: 'Blog' },
  { href: '/contact', label: 'Contact' },
] as const;
