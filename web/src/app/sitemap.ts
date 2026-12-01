import type { MetadataRoute } from 'next';
import { getSitemapEntries, SPECIAL_LISTS } from '@/lib/catalog';
import { absoluteUrl } from '@/lib/seo';

/** Static pages + every product (/product/show/{id}), list (/products/{type}) and category (/category/{type}). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { products, sections, categories } = await getSitemapEntries();
  const page = (path: string, changeFrequency: 'daily' | 'weekly' | 'monthly' | 'yearly', priority: number) => ({ url: absoluteUrl(path), changeFrequency, priority });

  return [
    page('/', 'daily', 1),
    page('/products', 'daily', 0.9),
    ...Object.keys(SPECIAL_LISTS).map((t) => page(`/products/${t}`, 'daily', 0.8)),
    ...sections.map((s) => page(`/products/${s}`, 'weekly', 0.8)),
    ...categories.map((c) => page(`/category/${c}`, 'weekly', 0.7)),
    ...products.map((p) => ({
      url: absoluteUrl(`/product/show/${p.id}`),
      lastModified: p.updated_at ? new Date(p.updated_at.replace(' ', 'T')) : undefined,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    page('/videos', 'weekly', 0.6),
    page('/business-guides', 'weekly', 0.6),
    page('/find-your-business', 'monthly', 0.5),
    ...['/about-us', '/contact-us', '/f-a-q-s', '/terms-and-conditions', '/privacy-policy', '/return-policy'].map((p) => page(p, 'monthly', 0.4)),
    ...['/privacypolicy', '/termsconditionss', '/refundpolicy', '/shippingpolicy', '/cancellationpolicy'].map((p) => page(p, 'yearly', 0.3)),
  ];
}
