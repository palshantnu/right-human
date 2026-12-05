/**
 * Catalog data access for server components (ISR). All data comes from the API
 * (/api/web/*); failures return empty data so builds and pages never crash.
 */
import { cache } from 'react';
import { ApiError, apiFetch, apiGetData } from '@/lib/api';
import type { HomeData, MenuCategory, PagesData, ProductCardData, ProductDetail, ProductList, ProductSort, Section } from '@/types/catalog';

async function safe<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) throw err;
    console.warn(`[catalog] ${(err as Error).message}`);
    return fallback;
  }
}

const EMPTY_HOME: HomeData = { sliders: [], top_categories: [], product_categories: [], featured: [], today_deal: [], best: [], new_arrival: [], videos: [], website: null };

export const getHome = cache(() => safe(() => apiGetData<HomeData>('/api/web/home', { tags: ['catalog'] }), EMPTY_HOME));
export const getMenu = cache(() => safe(() => apiGetData<MenuCategory[]>('/api/web/menu', { tags: ['catalog'] }), []));
export const getPages = cache(() =>
  safe(() => apiGetData<PagesData>('/api/web/pages', { tags: ['pages'] }), {
    about_us: null, contact: { email: null, phone: null, address: null }, privacy_policy: null, return_policy: null,
    terms: null, vendor_terms: null, social: {}, play_store_link: null, meta: { title: null, description: null, keywords: null }, faqs: [],
  } as PagesData),
);

/** /products/{type} — returns null when the section slug does not exist (404 page) */
export const getProductList = cache(async (type: string): Promise<ProductList | null> => {
  try {
    return await apiGetData<ProductList>(`/api/web/products/${encodeURIComponent(type)}`, { tags: ['catalog'] });
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    console.warn(`[catalog] ${(err as Error).message}`);
    return { type, title: 'Products', section: null, items: [] };
  }
});

export const getCategory = cache(async (slug: string): Promise<(Section & { sections: Section[] }) | null> => {
  try {
    return await apiGetData(`/api/web/category/${encodeURIComponent(slug)}`, { tags: ['catalog'] });
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    console.warn(`[catalog] ${(err as Error).message}`);
    return null;
  }
});

export const getProduct = cache(async (variantId: string | number): Promise<ProductDetail | null> => {
  try {
    return await apiGetData<ProductDetail>(`/api/web/product/${encodeURIComponent(String(variantId))}`, { tags: ['catalog'] });
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  }
});

export const getVideos = cache(() => safe(() => apiGetData<HomeData['videos']>('/api/web/videos', { tags: ['catalog'] }), []));

type SitemapEntries = { products: { id: number; updated_at: string | null }[]; sections: string[]; categories: string[] };
const EMPTY_SITEMAP: SitemapEntries = { products: [], sections: [], categories: [] };

/** Used by generateStaticParams + sitemap.ts: never throws (not even on 404), so a missing
 *  or older API can't break the build — pages are then rendered on demand (ISR). */
export const getSitemapEntries = cache(async (): Promise<SitemapEntries> => {
  try {
    return await apiGetData<SitemapEntries>('/api/web/sitemap', { tags: ['catalog'] });
  } catch (err) {
    console.warn(`[catalog] sitemap unavailable: ${(err as Error).message}`);
    return EMPTY_SITEMAP;
  }
});

/** All sections (sub-categories) flattened from the menu, for chips and footer links */
export async function getSections(): Promise<Section[]> {
  return (await getMenu()).flatMap((c) => c.sections);
}

// ── pure helpers (client-safe) ──────────────────────────────────────────────

export function discountPercent(p: { price: number; mrp: number }): number {
  if (!p.mrp || p.mrp <= p.price) return 0;
  return Math.round(((p.mrp - p.price) / p.mrp) * 100);
}

export function sortProducts(list: ProductCardData[], sort: ProductSort): ProductCardData[] {
  const copy = [...list];
  switch (sort) {
    case 'price-asc':
      return copy.sort((a, b) => a.price - b.price);
    case 'price-desc':
      return copy.sort((a, b) => b.price - a.price);
    case 'discount':
      return copy.sort((a, b) => b.discount - a.discount);
    default:
      return copy;
  }
}

export const sortOptions: { value: ProductSort; label: string }[] = [
  { value: 'featured', label: 'Featured' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'discount', label: 'Biggest Discount' },
];

export const productHref = (variantId: number | string) => `/product/show/${variantId}`;
export const SPECIAL_LISTS: Record<string, string> = {
  'new-arrival': 'New Arrivals',
  'today-deal': "Today's Deals",
  best: 'Best Sellers',
  featured: 'Featured Products',
};

/** WhatsApp number from admin → Manage Whatsapp (old API /api/whatsapp_credentials), or null. */
export const getWhatsAppNumber = cache(() =>
  safe(async () => {
    const res = await apiFetch<{ data?: { number?: string | null } | null }>('/api/whatsapp_credentials', { tags: ['pages'] });
    return res?.data?.number ?? null;
  }, null as string | null),
);

/** Shown ratings & reviews of a product (admin-added and approved customer reviews). */
export const getProductReviews = cache((productId: number) =>
  safe(
    () => apiGetData<import('@/types/reviews').ReviewSummary>(`/api/web/products/${productId}/reviews`, { tags: ['reviews', `reviews:${productId}`], revalidate: 300 }),
    { average: 0, count: 0, breakdown: {}, items: [] },
  ),
);
