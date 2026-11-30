/**
 * Metadata helpers. Every page calls buildMetadata() from generateMetadata so that
 * canonical URLs, Open Graph, Twitter cards and the robots switch are always consistent.
 */
import type { Metadata } from 'next';
import { siteConfig } from '@/config/site';

/** Absolute URL that follows the TRAILING_SLASH setting (must match the old site's URLs). */
export function absoluteUrl(path = '/'): string {
  const [pathname, query] = path.split('?');
  let clean = `/${pathname.replace(/^\/+/, '')}`;
  if (clean !== '/') {
    clean = clean.replace(/\/+$/, '');
    if (siteConfig.trailingSlash) clean += '/';
  }
  return `${siteConfig.url}${clean}${query ? `?${query}` : ''}`;
}

/**
 * ALLOW_INDEXING=false (staging) → noindex,nofollow on EVERY page, whatever the page asks for.
 * noIndex=true on a page (e.g. /login) → noindex,follow in production.
 */
export function robotsFor(noIndex = false): Metadata['robots'] {
  if (!siteConfig.allowIndexing) {
    return { index: false, follow: false, googleBot: { index: false, follow: false } };
  }
  if (noIndex) return { index: false, follow: true };
  return {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 },
  };
}

/** Dynamic Open Graph image (src/app/og/route.tsx). */
export function defaultOgImage(title?: string): string {
  return `${siteConfig.url}/og${title ? `?title=${encodeURIComponent(title)}` : ''}`;
}

type BuildMetadataInput = {
  /** Page title. Rendered through the "%s | Right Human" template unless absoluteTitle is set. */
  title: string;
  absoluteTitle?: boolean;
  description?: string;
  /** Path of the page, e.g. "/about" — used for the canonical URL. */
  path: string;
  images?: { url: string; alt: string; width?: number; height?: number }[];
  type?: 'website' | 'article';
  publishedTime?: string;
  modifiedTime?: string;
  noIndex?: boolean;
};

export function buildMetadata({
  title,
  absoluteTitle = false,
  description = siteConfig.description,
  path,
  images,
  type = 'website',
  publishedTime,
  modifiedTime,
  noIndex = false,
}: BuildMetadataInput): Metadata {
  const canonical = absoluteUrl(path);
  const fullTitle = absoluteTitle ? title : `${title} | ${siteConfig.name}`;
  const ogImages = images?.length ? images : [{ url: defaultOgImage(title), alt: fullTitle, width: 1200, height: 630 }];

  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical },
    robots: robotsFor(noIndex),
    openGraph: {
      title: fullTitle,
      description,
      url: canonical,
      siteName: siteConfig.name,
      locale: siteConfig.locale,
      type,
      images: ogImages,
      ...(type === 'article' ? { publishedTime, modifiedTime } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description,
      images: ogImages.map((i) => i.url),
      ...(siteConfig.twitterHandle ? { site: siteConfig.twitterHandle, creator: siteConfig.twitterHandle } : {}),
    },
  };
}
