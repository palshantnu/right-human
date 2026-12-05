/** schema.org JSON-LD builders. Render with <JsonLd data={...} />. */
import { siteConfig } from '@/config/site';
import { brand } from '@/data/site';
import { absoluteUrl } from '@/lib/seo';
import { productImage } from '@/lib/assets';
import { textOnly } from '@/lib/html';
import type { ProductCardData, ProductDetail } from '@/types/catalog';
import type { Post } from '@/types/blog';
import type { ReviewSummary } from '@/types/reviews';

const orgId = `${siteConfig.url}/#organization`;

export function organizationJsonLd() {
  const sameAs = [brand.playStoreUrl, ...brand.social.map((s) => s.url).filter(Boolean)];
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': orgId,
    name: brand.name,
    url: absoluteUrl('/'),
    logo: `${siteConfig.url}/images/brand/logo.png`,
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
 * Product with an Offer (no aggregateRating: there are no real reviews in the database).
 */
export function productJsonLd(p: ProductDetail, reviews?: ReviewSummary) {
  const rated = reviews && reviews.count > 0;
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.product.name,
    description: textOnly(p.product.meta_description || p.product.description || p.product.name, 5000),
    sku: `RH-${p.variant.id}`,
    image: p.gallery.map((g) => productImage(g.file, `product/${g.folder}`)),
    brand: { '@type': 'Brand', name: brand.name },
    offers: {
      '@type': 'Offer',
      url: absoluteUrl(`/product/show/${p.variant.id}`),
      priceCurrency: 'INR',
      price: p.variant.price,
      availability: p.variant.in_stock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: { '@id': orgId },
    },
    ...(rated
      ? {
          aggregateRating: { '@type': 'AggregateRating', ratingValue: reviews.average, reviewCount: reviews.count, bestRating: 5, worstRating: 1 },
          review: reviews.items.slice(0, 5).map((r) => ({
            '@type': 'Review',
            author: { '@type': 'Person', name: r.name },
            reviewRating: { '@type': 'Rating', ratingValue: r.rating, bestRating: 5 },
            ...(r.review ? { reviewBody: r.review } : {}),
            ...(r.date ? { datePublished: String(r.date).slice(0, 10) } : {}),
          })),
        }
      : {}),
  };
}

export function faqJsonLd(faqs: { question: string; answer: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: { '@type': 'Answer', text: textOnly(f.answer, 2000) },
    })),
  };
}

export function itemListJsonLd(name: string, products: ProductCardData[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name,
    itemListElement: products.map((p, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      url: absoluteUrl(`/product/show/${p.variant_id}`),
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
