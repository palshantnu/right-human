/** Shapes returned by the website API (/api/web/*). */

export type ProductCardData = {
  variant_id: number;
  product_id: number;
  name: string;
  variant_name: string | null;
  image: string | null;
  mrp: number;
  price: number;
  discount: number;
  stock: number;
  advance_amount: number;
  currency: string;
};

export type Section = { id: number; name: string; slug: string; image: string | null };
export type MenuCategory = Section & { sections: Section[] };

export type ProductList = {
  type: string;
  title: string;
  section: Section | null;
  items: ProductCardData[];
};

export type HomeData = {
  sliders: { id: number; image: string; link: string | null; position: number }[];
  top_categories: Section[];
  product_categories: Section[];
  featured: ProductCardData[];
  today_deal: ProductCardData[];
  best: ProductCardData[];
  new_arrival: ProductCardData[];
  videos: GalleryVideo[];
  website: Record<string, string | null> | null;
};

export type GalleryVideo = {
  id: number;
  title: string | null;
  description: string | null;
  video: string | null;
  product_name: string;
  variant_id: number | null;
};

export type ProductDetail = {
  variant: {
    id: number;
    name: string;
    price: number;
    mrp: number;
    discount: number;
    stock: number;
    in_stock: boolean;
    image: string | null;
    pdf: string | null;
    video: string | null;
    video_link: string | null;
    brand: string | null;
    specifications: string | null;
    descriptions: string | null;
    details: string | null;
  };
  product: {
    id: number;
    name: string;
    slug: string | null;
    description: string | null;
    specification_keys: string | null;
    specification_values: string | null;
    shipping_amt: number;
    shipping_duration: number | null;
    advance_amount: number;
    currency: string;
    category_id: number;
    meta_title: string | null;
    meta_description: string | null;
    meta_keywords: string | null;
    updated_at: string | null;
  };
  gallery: { file: string; folder: string }[];
  variants: { id: number; name: string; price: number; mrp: number; stock: number; image: string | null }[];
  attributes: { id: number; attribute_key: string; attribute_value: string; variant_id: number; active_attribute: number }[];
  colors: { id: string | null; images: string; variant_id: number; active_color: number }[];
  coupons: { id: number; coupan_code: string; coupan_type: string; coupan_value: number; minimum_amt: number }[];
  similar: ProductCardData[];
};

export type PagesData = {
  about_us: string | null;
  contact: { email: string | null; phone: string | null; address: string | null };
  privacy_policy: string | null;
  return_policy: string | null;
  terms: string | null;
  vendor_terms: string | null;
  social: Record<string, string | null>;
  play_store_link: string | null;
  meta: { title: string | null; description: string | null; keywords: string | null };
  faqs: { id: number; question: string; answer: string }[];
};

export type ProductSort = 'featured' | 'price-asc' | 'price-desc' | 'discount' | 'newest';
