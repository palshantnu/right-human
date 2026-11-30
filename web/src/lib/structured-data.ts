/** schema.org JSON-LD builders. Render with <JsonLd data={...} />. */
import { siteConfig } from '@/config/site';
import { absoluteUrl } from '@/lib/seo';
import type { Post } from '@/types/blog';

export function organizationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${siteConfig.url}/#organization`,
    name: siteConfig.name,
    url: absoluteUrl('/'),
    logo: `${siteConfig.url}/icon.svg`,
    ...(siteConfig.socialLinks.length ? { sameAs: siteConfig.socialLinks } : {}),
    ...(siteConfig.contactEmail || siteConfig.contactPhone
      ? {
          contactPoint: {
            '@type': 'ContactPoint',
            contactType: 'customer support',
            ...(siteConfig.contactEmail ? { email: siteConfig.contactEmail } : {}),
            ...(siteConfig.contactPhone ? { telephone: siteConfig.contactPhone } : {}),
          },
        }
      : {}),
  };
}

export function websiteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${siteConfig.url}/#website`,
    name: siteConfig.name,
    url: absoluteUrl('/'),
    inLanguage: siteConfig.language,
    publisher: { '@id': `${siteConfig.url}/#organization` },
  };
}

export type BreadcrumbItem = { name: string; path: string };

export function breadcrumbJsonLd(items: BreadcrumbItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function articleJsonLd(post: Post, imageUrl: string | null) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.meta_description ?? post.excerpt ?? undefined,
    mainEntityOfPage: absoluteUrl(`/blog/${post.slug}`),
    ...(imageUrl ? { image: [imageUrl] } : {}),
    datePublished: post.published_at ?? post.created_at ?? undefined,
    dateModified: post.updated_at ?? post.published_at ?? undefined,
    author: post.author_name
      ? { '@type': 'Person', name: post.author_name }
      : { '@type': 'Organization', name: siteConfig.name },
    publisher: { '@id': `${siteConfig.url}/#organization` },
  };
}
