/** Catalog types. Shaped so they can later be filled from the API with the same fields. */

export type CategorySlug =
  | 'packaged-drinking-water'
  | 'ice-candy-ice-pop'
  | 'ice-snow-bingsu'
  | 'food-machines'
  | 'packaging-printing'
  | 'raw-material'
  | 'business-guides';

export type Category = {
  slug: CategorySlug;
  name: string;
  shortName: string;
  description: string;
  /** Tile / banner art (replace with a real photo, same path or new path). */
  image: string;
  /** Old righthuman.in category slugs (/products/<slug>) that 301 to this category. */
  legacySlugs: string[];
};

export type ProductImage = { src: string; alt: string };

export type ProductSpec = { label: string; value: string };

export type Product = {
  /** Old righthuman.in id (/product/show/<id>) for 301 redirects. */
  legacyId?: number;
  slug: string;
  name: string;
  category: CategorySlug;
  /** Selling price in INR (whole rupees). */
  price: number;
  /** MRP in INR. Discount % is computed from price and MRP. */
  mrp: number;
  rating: number;
  reviewCount: number;
  shortDescription: string;
  description: string;
  highlights: string[];
  inTheBox: string[];
  specs: ProductSpec[];
  images: ProductImage[];
  tags: Array<'new' | 'deal' | 'bestseller' | 'patented'>;
  inStock: boolean;
};

export type ProductSort = 'featured' | 'price-asc' | 'price-desc' | 'discount' | 'rating';
