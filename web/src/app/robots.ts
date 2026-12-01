import type { MetadataRoute } from 'next';
import { siteConfig } from '@/config/site';

/** ALLOW_INDEXING=false (staging) → disallow everything. */
export default function robots(): MetadataRoute.Robots {
  if (!siteConfig.allowIndexing) {
    return { rules: { userAgent: '*', disallow: '/' } };
  }
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/user/', '/cart', '/wishlist', '/product/checkout', '/product/Directcheckout/', '/product/order/', '/api/'] },
    sitemap: `${siteConfig.url}/sitemap.xml`,
    host: siteConfig.url,
  };
}
