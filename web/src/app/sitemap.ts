import type { MetadataRoute } from 'next';
import { mainNav } from '@/config/site';
import { getPosts } from '@/lib/blog';
import { absoluteUrl } from '@/lib/seo';

/** Static pages + dynamic pages from the API. Revalidated with REVALIDATE_SECONDS via the fetch cache. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPages: MetadataRoute.Sitemap = mainNav.map((item) => ({
    url: absoluteUrl(item.href),
    changeFrequency: item.href === '/' ? 'daily' : 'monthly',
    priority: item.href === '/' ? 1 : 0.7,
  }));

  const posts = await getPosts();
  const postPages: MetadataRoute.Sitemap = posts.map((post) => ({
    url: absoluteUrl(`/blog/${post.slug}`),
    lastModified: post.updated_at ?? post.published_at ?? undefined,
    changeFrequency: 'weekly',
    priority: 0.6,
  }));

  return [...staticPages, ...postPages];
}
