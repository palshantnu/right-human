/** schema.org JSON-LD builders. Render with <JsonLd data={...} />. */
import { siteConfig } from '@/config/site';
import { brand } from '@/data/site';
import { absoluteUrl } from '@/lib/seo';
import type { Category, Product } from '@/types/catalog';
import type { Faq } from '@/types/content';
import type { Post } from '@/types/blog';

const orgId = `${siteConfig.url}/#organization`;
const toAbsolute = (src: string) => (src.startsWith('http') ? src : `${siteConfig.url}${src}`);

export function organizationJsonLd() {
  const sameAs = [brand.playStoreUrl, ...brand.social.map((s) => s.url).filter(Boolean)];
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': orgId,
    name: brand.name,
    url: absoluteUrl('/'),
    logo: `${siteConfig.url}/icon.svg`,
    description: brand.description,
    sameAs,
    contactPoint: [
      { '@type': 'ContactPoint', telephone: brand.concernsPhone.tel, contactType: 'customer support', areaServed: 'IN', availableLanguage: ['en', 'hi'] },
      { '@type': 'ContactPoint', telephone: `+${brand.whatsapp.number}`, contactType: 'sales', areaServed: 'IN' },
    ],
  };
}

export function websiteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${siteConfig.url}/#website`,
    name: brand.name,
    url: absoluteUrl('/'),
    inLanguage: siteConfig.language,
    publisher: { '@id': orgId },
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

/**
 * Product with an Offer. aggregateRating is deliberately NOT included: the ratings in
 * src/data are samples. Add it only once ratings come from real customer reviews.
 */
export function productJsonLd(product: Product, category: Category | null) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    sku: product.legacyId ? `RH-${product.legacyId}` : product.slug,
    image: product.images.map((i) => toAbsolute(i.src)),
    brand: { '@type': 'Brand', name: brand.name },
    ...(category ? { category: category.name } : {}),
    offers: {
      '@type': 'Offer',
      url: absoluteUrl(`/product/${product.slug}`),
      priceCurrency: 'INR',
      price: product.price,
      availability: product.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: { '@id': orgId },
    },
  };
}

export function faqJsonLd(faqs: Faq[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: { '@type': 'Answer', text: f.answer },
    })),
  };
}

export function itemListJsonLd(name: string, products: Product[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name,
    itemListElement: products.map((p, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      url: absoluteUrl(`/product/${p.slug}`),
      name: p.name,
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
    author: post.author_name ? { '@type': 'Person', name: post.author_name } : { '@type': 'Organization', name: brand.name },
    publisher: { '@id': orgId },
  };
}
