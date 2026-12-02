/**
 * App-side view models. Raw responses from the old app API (/api/*, see api/src/routes/legacy.routes.js)
 * are mapped into these in src/lib/api.ts, so screens never deal with the legacy field names.
 */

export type Product = {
  product_id: number;
  variant_id: number;
  name: string;
  variant_name: string | null;
  image: string | null;
  price: number;
  mrp: number;
  discount: number;
  advance_amount: number;
  stock: number | null;
};

export type Category = { id: number; name: string; image: string | null };
export type Section = { id: number; name: string; slug: string; image: string | null };
export type Banner = { image: string; link: string | null };

export type HomeData = {
  topBanners: Banner[];
  centerBanners: string[];
  bottomBanners: string[];
  productCategories: Category[];
  serviceCategories: Category[];
  newArrivals: Product[];
  featured: Product[];
  best: Product[];
  todayDeals: Product[];
  allProducts: Product[];
};

export type Coupon = { id: number; code: string; type: string; value: number; minimum: number };

export type ProductDetail = {
  product: Product & {
    description: string | null;
    specifications: string | null;
    brand: string | null;
    video: string | null;
  };
  images: { file: string; slot: number }[];
  attributes: { variant_id: number; label: string; active: boolean }[];
  coupons: Coupon[];
  similar: Product[];
  inWishlist: boolean;
};

export type Video = { id: number; title: string | null; description: string | null; video: string | null; product: Product };

/** Logged-in user. user_id is what the old app sends as user_id in every request. */
export type SessionUser = { user_id: number; name: string | null; email: string | null; phone: string | null; referral_id: string | null };

export type CartItem = Product & { quantity: number; total: number };
export type Cart = { items: CartItem[]; count: number; subtotal: number; shipping: number; total: number; advance: number };

/** Saved delivery address, same keys the old app sends (delivery-address / fetchaddress). */
export type LegacyAddress = {
  user_name: string;
  user_mail: string;
  user_phone: string;
  user_country: string | number;
  user_pincode: string;
  user_state: string;
  user_city: string;
  user_area: string;
  user_landmark: string;
  user_location_street: string;
  user_id?: string | number;
};

export type BuyNowSummary = {
  inStock: boolean;
  message: string;
  product: { variant_id: number; product_id: number; name: string; image: string | null; price: number; mrp: number; delivery: number } | null;
  gatewayKey: string | null;
  coupons: { code: string; value: string; minimum: number; end_date: string }[];
};

export type OrderRow = {
  id: number;
  order_id: number;
  invoice_number: string;
  product_id: number;
  variant_id: number;
  product_name: string;
  variant_name: string | null;
  unit_price: number;
  quantity: number;
  status: number;
  delivery_status: number;
  track_link: string | null;
  image: string | null;
  created_at: string | null;
  remaining_amount: number;
  partial_amount: number;
  pdf: string | null;
  shipping_address: Partial<LegacyAddress> | null;
};

export type TeamData = {
  members: { id: number; name: string | null; phone: string | null; activate: number }[];
  pairs: number;
  totalMembers: number;
  wallet: number;
  spend: number;
  orders: number;
  wishlist: number;
  referral: string | null;
};

export type Withdrawal = { id: number; amount: number; status: number; datetime: string; bankaccountnumber: string };

export type Faq = { id: number; question: string; answer: string };
