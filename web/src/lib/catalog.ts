/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  CATALOG DATA ACCESS — the one file to change when moving to the API.
 *  Pages and components never import src/data/products|categories directly.
 *  Every function is async so callers already await, like real API calls.
 * ─────────────────────────────────────────────────────────────────────────────
 */
import { categories } from '@/data/categories';
import { products } from '@/data/products';
import type { Category, CategorySlug, Product, ProductSort } from '@/types/catalog';

export async function getCategories(): Promise<Category[]> {
  return categories;
}

export async function getCategory(slug: string): Promise<Category | null> {
  return categories.find((c) => c.slug === slug) ?? null;
}

export async function getProducts(): Promise<Product[]> {
  return products;
}

export async function getProduct(slug: string): Promise<Product | null> {
  return products.find((p) => p.slug === slug) ?? null;
}

export async function getProductsByCategory(slug: CategorySlug): Promise<Product[]> {
  return products.filter((p) => p.category === slug);
}

export async function getProductsByTag(tag: Product['tags'][number], limit = 8): Promise<Product[]> {
  return products.filter((p) => p.tags.includes(tag)).slice(0, limit);
}

export async function getRelatedProducts(product: Product, limit = 8): Promise<Product[]> {
  const sameCategory = products.filter((p) => p.category === product.category && p.slug !== product.slug);
  const others = products.filter((p) => p.category !== product.category && p.tags.includes('bestseller'));
  return [...sameCategory, ...others].slice(0, limit);
}

/** Lowest selling price in a category (for "from ₹X" labels). */
export async function getCategoryStartingPrice(slug: CategorySlug): Promise<number | null> {
  const prices = products.filter((p) => p.category === slug).map((p) => p.price);
  return prices.length ? Math.min(...prices) : null;
}

// ── pure helpers (safe in client components) ─────────────────────────────────

export function discountPercent(product: Pick<Product, 'price' | 'mrp'>): number {
  if (!product.mrp || product.mrp <= product.price) return 0;
  return Math.round(((product.mrp - product.price) / product.mrp) * 100);
}

export function sortProducts(list: Product[], sort: ProductSort): Product[] {
  const copy = [...list];
  switch (sort) {
    case 'price-asc':
      return copy.sort((a, b) => a.price - b.price);
    case 'price-desc':
      return copy.sort((a, b) => b.price - a.price);
    case 'discount':
      return copy.sort((a, b) => discountPercent(b) - discountPercent(a));
    case 'rating':
      return copy.sort((a, b) => b.rating - a.rating);
    default:
      return copy;
  }
}

export const sortOptions: { value: ProductSort; label: string }[] = [
  { value: 'featured', label: 'Featured' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'discount', label: 'Biggest Discount' },
  { value: 'rating', label: 'Top Rated' },
];
