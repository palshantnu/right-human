import type { MetadataRoute } from 'next';
import { policyLinks } from '@/data/site';
import { getCategories, getProducts } from '@/lib/catalog';
import { absoluteUrl } from '@/lib/seo';

/** All indexable static pages + every category and product (from static data). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [categories, products] = await Promise.all([getCategories(), getProducts()]);

  const staticPages: MetadataRoute.Sitemap = [
    { url: absoluteUrl('/'), changeFrequency: 'daily', priority: 1 },
    { url: absoluteUrl('/products'), changeFrequency: 'daily', priority: 0.9 },
    { url: absoluteUrl('/business-guides'), changeFrequency: 'weekly', priority: 0.8 },
    { url: absoluteUrl('/find-your-business'), changeFrequency: 'monthly', priority: 0.6 },
    { url: absoluteUrl('/about'), changeFrequency: 'monthly', priority: 0.5 },
    { url: absoluteUrl('/contact'), changeFrequency: 'monthly', priority: 0.5 },
    { url: absoluteUrl('/faqs'), changeFrequency: 'monthly', priority: 0.5 },
    ...policyLinks.map((p) => ({ url: absoluteUrl(p.href), changeFrequency: 'yearly' as const, priority: 0.2 })),
  ];

  const categoryPages: MetadataRoute.Sitemap = categories.map((c) => ({
    url: absoluteUrl(`/category/${c.slug}`),
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  const productPages: MetadataRoute.Sitemap = products.map((p) => ({
    url: absoluteUrl(`/product/${p.slug}`),
    changeFrequency: 'weekly',
    priority: 0.7,
    images: [absoluteUrl(p.images[0].src)],
  }));

  return [...staticPages, ...categoryPages, ...productPages];
}
