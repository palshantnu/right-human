/**
 * Every server call the app makes. Paths, methods and request bodies are copied from the old
 * app (righthumanapp/src/screens/*) so the API (api/src/routes/legacy.routes.js) needs no change.
 * Responses are mapped to the view models in ./types so screens never see legacy field names.
 */
import { Platform } from 'react-native';
import { getVersion } from 'react-native-device-info';
import { config } from './config';
import type {
  Banner, BuyNowSummary, Cart, CartItem, Category, Faq, HomeData, LegacyAddress, OrderRow,
  Product, ProductDetail, SessionUser, Video,
} from './types';

type Raw = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

export class ApiError extends Error {
  constructor(message: string, public status = 0, public errors: Record<string, string[]> = {}) {
    super(message);
  }
}

export const APP_VERSION = (() => {
  try {
    return getVersion() || config.appVersion;
  } catch {
    return config.appVersion;
  }
})();

async function request<T = Raw>(path: string, init?: RequestInit, base = config.apiUrl): Promise<T> {
  let res: Response;
  try {
    // X-App-Version marks the new app, so LEGACY_FORCE_UPDATE (old-app "please update") never blocks it.
    const headers = { ...(init?.headers as Record<string, string> | undefined), 'X-App-Version': APP_VERSION, 'X-App-Platform': Platform.OS };
    res = await fetch(`${base}/${path}`, { ...init, headers });
  } catch {
    throw new ApiError('No internet connection. Please try again.');
  }
  const text = await res.text();
  let json: Raw | null = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  if (!res.ok) {
    const errors = (json?.errors ?? {}) as Record<string, string[]>;
    const first = Object.values(errors)[0]?.[0];
    throw new ApiError(first ?? json?.message ?? `Request failed (${res.status})`, res.status, errors);
  }
  return (json ?? (text as unknown)) as T;
}

/** Endpoints only the new API has (referral program): config.newApiUrl until go-live, then the same server. */
const getNew = <T = Raw>(path: string) => request<T>(path, { headers: { Accept: 'application/json' } }, config.newApiUrl);
const postNew = <T = Raw>(path: string, body: unknown) =>
  request<T>(path, { method: 'POST', headers: { 'Content-Type': 'application/json;charset=utf-8', Accept: 'application/json' }, body: JSON.stringify(body) }, config.newApiUrl);

/** getData() in the old app */
const get = <T = Raw>(path: string) => request<T>(path, { headers: { Accept: 'application/json' } });

/** postData() in the old app: JSON body */
const post = <T = Raw>(path: string, body: unknown) =>
  request<T>(path, { method: 'POST', headers: { 'Content-Type': 'application/json;charset=utf-8', Accept: 'application/json' }, body: JSON.stringify(body) });

const n = (v: unknown) => {
  const x = Number(v);
  return Number.isFinite(x) ? x : 0;
};
const enc = encodeURIComponent;
/** user id as the old app sends it ('' for guests) */
const uid = (id?: number | string | null) => (id === null || id === undefined ? '' : String(id));

/* ── mapping ──────────────────────────────────────────────────────────── */

export function toProduct(r: Raw): Product {
  const price = n(r.selling_price ?? r.unit_price);
  const mrp = n(r.mrp) || price;
  return {
    // Home rails: id = product id + variant_id. Search: id = variant id + product_id.
    variant_id: n(r.variant_id ?? r.id),
    product_id: n(r.product_id ?? r.id),
    name: String(r.name ?? r.variant_name ?? r.product_name ?? ''),
    variant_name: r.variant_name ?? null,
    image: r.image ?? r.product_img ?? null,
    price,
    mrp,
    discount: mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0,
    advance_amount: n(r.advance_amount),
    stock: r.variant_stock ?? r.stock ?? null,
  };
}
const products = (list: unknown): Product[] => (Array.isArray(list) ? list.map(toProduct).filter((p) => p.variant_id > 0) : []);

/* ── auth & profile ───────────────────────────────────────────────────── */

export async function sendLoginOtp(phone: string) {
  const res = await post<Raw>('loginpostotp', { phone });
  if (!res?.status) throw new ApiError(res?.message ?? 'Could not send OTP');
  return res;
}

/** ref_code / visitor_id (optional, new): partner referral; the body is the old one when there is none. */
export async function verifyLoginOtp(mobilenumber: string, otp: string, device_token: string, ref_code?: string | null, visitor_id?: string | null): Promise<SessionUser> {
  const res = await post<Raw>('verifyotppost', {
    mobilenumber, otp, device_token,
    ...(ref_code ? { ref_code } : {}),
    ...(visitor_id ? { visitor_id } : {}),
    want_token: 1,
  });
  if (res?.message !== 'Login successful.' || !res.user) throw new ApiError(res?.message ?? 'Invalid OTP');
  return { ...normalizeUser(res.user), token: typeof res.token === 'string' ? res.token : null };
}

export function normalizeUser(u: Raw): SessionUser {
  return {
    user_id: n(u.user_id ?? u.id),
    name: u.name ?? u.user_name ?? null,
    email: u.email ?? u.user_mail ?? null,
    phone: u.phone ?? u.user_phone ?? null,
  };
}

export async function getProfile(id: number): Promise<SessionUser | null> {
  const res = await post<Raw>('userprofile', { id });
  return res?.status ? normalizeUser(res.data) : null;
}

export async function updateProfile(id: number, name: string, email: string) {
  const res = await post<Raw>('update', { id, name, email });
  if (res?.success !== 'User updated successfully.') {
    const errs = res?.error as Record<string, string[]> | undefined;
    throw new ApiError(errs ? Object.values(errs)[0]?.[0] ?? 'Could not update profile' : 'Could not update profile');
  }
}

/* ── catalog ──────────────────────────────────────────────────────────── */

const homeCache = new Map<string, { at: number; data: HomeData }>();

/** GET index?user_id= (cached for a minute; pass fresh=true on pull-to-refresh) */
export async function getHome(userId?: number | null, fresh = false): Promise<HomeData> {
  const key = uid(userId);
  const hit = homeCache.get(key);
  if (!fresh && hit && Date.now() - hit.at < 60_000) return hit.data;
  const data = await fetchHome(key);
  homeCache.set(key, { at: Date.now(), data });
  return data;
}

async function fetchHome(userKey: string): Promise<HomeData> {
  const r = await get<Raw>(`index?user_id=${enc(userKey)}`);
  const cats = (list: unknown): Category[] =>
    Array.isArray(list) ? list.map((c: Raw) => ({ id: n(c.id), name: String(c.cat_name ?? ''), image: c.cat_img ?? null })) : [];
  return {
    topBanners: Array.isArray(r.topbanners) ? r.topbanners.map((b: Raw): Banner => ({ image: b.banner, link: b.link ?? null })).filter((b: Banner) => b.image) : [],
    centerBanners: Array.isArray(r.centerbanners) ? r.centerbanners.filter(Boolean) : [],
    bottomBanners: Array.isArray(r.bottombanners) ? r.bottombanners.filter(Boolean) : [],
    productCategories: cats(r.productcategory),
    serviceCategories: cats(r.servicecategory),
    newArrivals: products(r.new_arrivals?.data),
    featured: products(r.feature_product),
    best: products(r.best_product),
    todayDeals: products(r.todaydeal_product),
    allProducts: products(r.allProducts?.data),
  };
}

/** Sub-categories (manage_sections) of a section category by name; the old home uses "Machine". */
export async function getSections(catName: string) {
  const r = await get<Raw>(`Allcategory/${enc(catName)}`);
  const list: Raw[] = Array.isArray(r?.data) ? r.data : [];
  return list
    .filter((s) => String(s.section_status ?? '1') === '1')
    .map((s) => ({ id: n(s.id), name: String(s.section_name ?? ''), slug: String(s.section_slug ?? ''), image: s.section_img ?? null }));
}

/** Products of a sub-category (section_slug) */
export async function getSectionProducts(slug: string): Promise<{ title: string; items: Product[] }> {
  const r = await get<Raw>(`Allproduct/${enc(slug)}`);
  return { title: String(r?.cat_name ?? slug), items: products(r?.data) };
}

export type ListKind = 'new' | 'today' | 'featured' | 'best';
export async function getList(kind: ListKind, userId?: number | null): Promise<Product[]> {
  const u = uid(userId);
  const suffix = u ? `/${enc(u)}` : '';
  switch (kind) {
    case 'new':
      return products((await get<Raw>(`viewallnewArrival${suffix}`))?.data);
    case 'today':
      return products(await get(`viewalltodaydealProduct${suffix}`));
    case 'featured':
      return products(await get(`viewallfeatureProduct${suffix}`));
    case 'best':
      return products(await get(`viewallbestProduct${suffix}`));
  }
}

export async function searchProducts(text: string, userId?: number | null): Promise<Product[]> {
  const t = text.trim();
  if (!t) return [];
  const u = uid(userId);
  return products(await get(`productSearch/${enc(t)}${u ? `/${enc(u)}` : ''}`));
}

export async function getProduct(variantId: number, userId?: number | null): Promise<ProductDetail | null> {
  const r = await get<Raw>(`productdetails?variant_id=${variantId}&user_id=${enc(uid(userId))}`);
  if (Number(r?.status) !== 1 || !r.product) return null;
  const p = r.product as Raw;
  const imgs = r.product_images ?? {};
  const images = [imgs.image1, imgs.image2, imgs.image3, imgs.image4, imgs.image5]
    .map((file, i) => ({ file, slot: i + 1 }))
    .filter((x): x is { file: string; slot: number } => typeof x.file === 'string' && x.file.length > 0);

  // attribute rows: one per option (attribute_value) with the variant that has it
  const attributes: ProductDetail['attributes'] = (Array.isArray(r.attribute) ? r.attribute : [])
    .map((a: Raw) => ({ variant_id: n(a.variant_id), label: [a.attribute_key, a.attribute_value].filter(Boolean).join(': ') || `Option ${a.id}`, active: n(a.active_attribute) === 1 }))
    .filter((a: { variant_id: number }) => a.variant_id > 0);

  return {
    product: {
      ...toProduct({ ...p, variant_id: p.id, product_id: p.product_id, name: p.variant_name, image: p.product_img }),
      description: p.description ?? null,
      specifications: p.specifications ?? null,
      brand: p.brand ?? null,
      video: p.video ?? null,
      stock: p.stock ?? null,
    },
    images,
    attributes,
    coupons: (Array.isArray(r.coupans) ? r.coupans : []).map((c: Raw) => ({
      id: n(c.id), code: String(c.coupan_code ?? ''), type: String(c.coupan_type ?? ''), value: n(c.coupan_value), minimum: n(c.minimum_amt),
    })),
    similar: products(r.similar_product),
    inWishlist: r.wishexist === true || r.wishexist === 'true' || r.wishexist === 1,
  };
}

/** Videos tab: same call as the old app (getData('galleryshow')); server returns them in random order */
export async function getVideos(): Promise<Video[]> {
  const r = await get<Raw>('galleryshow');
  const list: Raw[] = Array.isArray(r?.data) ? r.data : [];
  return list
    .map((v) => ({
      id: `${v.id}-${v.variant_id}-${v.Video}`,
      title: v.Title ?? null,
      description: v.Description ?? null,
      video: v.Video ?? null,
      product: toProduct(v),
    }))
    .filter((v) => !!v.video);
}

/* ── cart & wishlist (same bodies as the old app: product_id, variant_id, user_id) ── */

type Ids = { product_id: number; variant_id: number };

export async function getCart(userId: number): Promise<Cart> {
  const r = await get<Raw>(`cartData/${userId}`);
  const items: CartItem[] = (Array.isArray(r?.data) ? r.data : []).map((row: Raw) => ({
    ...toProduct(row),
    quantity: n(row.quantity),
    total: n(row.total_price) || n(row.selling_price) * n(row.quantity),
  }));
  const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const shipping = n(r?.shipping_charge);
  // Same rule as the old BuyNowScreen: advance = Σ advance_amount × quantity
  const advance = items.reduce((s, i) => s + i.advance_amount * i.quantity, 0);
  return { items, count: items.reduce((s, i) => s + i.quantity, 0), subtotal, shipping, total: subtotal, advance };
}

export async function addToCart(userId: number, p: Ids, staffId?: string | null) {
  const res = await post<Raw>('addtocart', { product_id: p.product_id, variant_id: p.variant_id, user_id: userId, ...(staffId ? { staff_id: staffId } : {}) });
  if (!res?.status) throw new ApiError(res?.message ?? 'Could not add to cart');
  return res;
}
export async function addQty(userId: number, p: Ids) {
  const res = await post<Raw>('addqtytocart', { product_id: p.product_id, variant_id: p.variant_id, user_id: userId });
  if (String(res?.status) !== '1') throw new ApiError(res?.message ?? 'Could not update quantity');
}
export async function removeQty(userId: number, p: Ids) {
  const res = await post<Raw>('removeqtycart', { product_id: p.product_id, variant_id: p.variant_id, user_id: userId });
  if (String(res?.status) !== '1') throw new ApiError(res?.message ?? 'Could not update quantity');
}
export async function removeFromCart(userId: number, p: Ids) {
  await post('removefromcart', { product_id: p.product_id, variant_id: p.variant_id, user_id: userId });
}

export async function getWishlist(userId: number): Promise<Product[]> {
  const r = await get<Raw>(`wishlistData/${userId}`);
  return products(r?.data);
}
export async function addToWishlist(userId: number, p: Ids) {
  const res = await post<Raw>('addtowish', { user_id: userId, variant_id: p.variant_id, product_id: p.product_id });
  if (String(res?.status) !== '1') throw new ApiError(res?.message ?? 'Could not save');
}
export async function removeFromWishlist(userId: number, p: Ids) {
  const res = await post<Raw>('removefromwish', { user_id: userId, variant_id: p.variant_id, product_id: p.product_id });
  if (String(res?.status) !== '1') throw new ApiError(res?.message ?? 'Could not remove');
}

/* ── address & checkout ───────────────────────────────────────────────── */

export async function getAddress(userId: number): Promise<LegacyAddress | null> {
  const r = await get<Raw>(`fetchaddress/${userId}`);
  if (!r?.status || r.message === 'data not found') return null;
  return r as LegacyAddress;
}

/** Same body as the old AddressSheet (user_area carries the street address). */
export async function saveAddress(userId: number, a: Omit<LegacyAddress, 'user_id' | 'user_location_street'>) {
  await post('delivery-address', {
    user_id: userId,
    user_name: a.user_name,
    user_phone: a.user_phone,
    user_mail: a.user_mail,
    user_country: a.user_country,
    user_pincode: a.user_pincode,
    user_state: a.user_state,
    user_city: a.user_city,
    user_area: a.user_area,
    user_landmark: a.user_landmark,
  });
}

/** buy-now: product summary + Razorpay public key (gateway_key) + the user's coupons */
export async function buyNowSummary(userId: number, p: Ids): Promise<BuyNowSummary> {
  const r = await post<Raw>('buy-now', { user_id: userId, variant_id: p.variant_id, product_id: p.product_id });
  const d = r?.product_detail && !Array.isArray(r.product_detail) ? (r.product_detail as Raw) : null;
  return {
    inStock: String(r?.status) === '1',
    message: String(r?.message ?? ''),
    product: d
      ? { variant_id: n(d.id), product_id: n(d.product_id), name: String(d.variant_name ?? ''), image: d.product_img ?? null, price: n(d.selling_price), mrp: n(d.mrp), delivery: n(d.delivery_charges) }
      : null,
    gatewayKey: r?.payment_gateway?.gateway_key ?? null,
    coupons: (Array.isArray(r?.available_coupans) ? r.available_coupans : []).map((c: Raw) => ({
      code: String(c.coupan_code ?? ''),
      value: c.coupan_type === 'fixed' ? `₹${c.coupan_value}` : `${c.coupan_value}%`,
      minimum: n(c.minimum_order_amt_redeem),
      end_date: String(c.end_date ?? '').slice(0, 10),
    })),
  };
}

type OrderResult = { status?: boolean; massege?: string; order_id?: number };
const orderId = (r: OrderResult) => {
  if (!r?.status) throw new ApiError(r?.massege ?? 'Order failed');
  return n(r.order_id);
};

/** Cart checkout: advance paid online, rest cash on delivery */
export async function checkoutCartCod(userId: number, address: LegacyAddress, advance: number, razorpayId: string) {
  return orderId(await post('checkoutcart', { user_id: userId, shipping_address: address, billing_address: address, advance_amount: advance, razorpay_order_id: razorpayId }));
}
/** Cart checkout: full amount paid online */
export async function checkoutCartOnline(userId: number, address: LegacyAddress, razorpayId: string) {
  return orderId(await post('checkoutcartonline', { user_id: userId, shipping_address: address, billing_address: address, razorpay_order_id: razorpayId }));
}
type DirectBody = { userId: number; address: LegacyAddress; product: Ids; razorpayId: string; staffId?: string | null };
/** Buy now: advance paid online, rest cash on delivery */
export async function buyNowCod({ userId, address, product, razorpayId, staffId }: DirectBody, advance: number) {
  return orderId(await post('buynow_caseondelivery', {
    user_id: userId, shipping_address: address, billing_address: address, variant_id: product.variant_id, product_id: product.product_id,
    advance_amount: advance, staff_id: staffId ?? undefined, razorpay_order_id: razorpayId,
  }));
}
/** Buy now: full amount paid online */
export async function buyNowOnline({ userId, address, product, razorpayId, staffId }: DirectBody) {
  return orderId(await post('buynow_online', {
    user_id: userId, shipping_address: address, billing_address: address, variant_id: product.variant_id, product_id: product.product_id,
    staff_id: staffId ?? undefined, razorpay_order_id: razorpayId,
  }));
}

/** Abandoned payment (old app calls these when the Razorpay sheet fails or is closed) */
export const directOrderCancel = (userId: number, productId: number) => post('direct_order_cancel', { user_id: userId, product_id: productId }).catch(() => null);
export const cartOrderCancel = (userId: number) => post('cart_order_cancel', { user_id: userId }).catch(() => null);

/* ── orders ───────────────────────────────────────────────────────────── */

export async function getOrders(userId: number): Promise<OrderRow[]> {
  const r = await get<Raw>(`orderdata/${userId}`);
  return (Array.isArray(r?.data) ? r.data : []).map((o: Raw) => ({
    id: n(o.id),
    order_id: n(o.order_id),
    invoice_number: String(o.invoice_number ?? ''),
    product_id: n(o.product_id),
    variant_id: n(o.variant_id),
    product_name: String(o.product_name ?? ''),
    variant_name: o.variant_name ?? null,
    unit_price: n(o.unit_price),
    quantity: n(o.quantity) || 1,
    status: n(o.order_status),
    delivery_status: n(o.delivery_status),
    track_link: o.track_link ?? null,
    image: o.product_img ?? null,
    created_at: o.created_at ?? null,
    remaining_amount: n(o.remaining_amount),
    partial_amount: n(o.partial_amount),
    pdf: o.pdf ?? null,
    shipping_address: o.shipping_address && typeof o.shipping_address === 'object' ? o.shipping_address : null,
  }));
}

/** order_details id; allowed while status is 0, 1 or 2 */
export async function cancelOrder(id: number) {
  const r = await get<Raw>(`cancelorder/${id}`);
  if (n(r?.Order_cancel) !== 1) throw new ApiError('This order can no longer be cancelled');
}

/** Same labels as the old MyOrderScreen */
export const ORDER_STATUS: Record<number, string> = { 0: 'Pending', 1: 'Order placed', 2: 'Ready to ship', 3: 'Dispatched', 4: 'Cancelled', 5: 'Delivered' };

/* ── support ─────────────────────────────────────────────────────────── */

export async function createTicket(t: { user_id: number; name: string; email: string; mobile: string; order_number: string; description: string }) {
  const r = await post<Raw>('ticketsupport', t);
  if (!r?.success) throw new ApiError(r?.message ?? 'Could not create ticket');
  return String(r.message ?? 'Support ticket created successfully!');
}

/* ── content ──────────────────────────────────────────────────────────── */

const firstRow = async (path: string) => {
  const r = await get<Raw[]>(path);
  return (Array.isArray(r) ? r[0] : null) ?? {};
};

export type PageKey = 'about' | 'privacy' | 'returns' | 'terms';
export async function getPage(key: PageKey): Promise<{ title: string; html: string }> {
  switch (key) {
    case 'about':
      return { title: 'About us', html: (await firstRow('about')).about_us ?? '' };
    case 'privacy':
      return { title: 'Privacy policy', html: (await firstRow('privacy_policy')).privacy_policy ?? '' };
    case 'returns':
      return { title: 'Return policy', html: (await firstRow('return_policy')).return_policy ?? '' };
    case 'terms':
      return { title: 'Terms & conditions', html: (await firstRow('term_conditions')).user_term_and_condition ?? '' };
  }
}

export async function getContact(): Promise<{ email: string | null; phone: string | null; address: string | null }> {
  const r = await firstRow('contact');
  return { email: r.email ?? null, phone: r.phone ?? null, address: r.address ?? null };
}

export async function getFaqs(): Promise<Faq[]> {
  const r = await get<Raw[]>('faqs');
  return (Array.isArray(r) ? r : [])
    .filter((f) => String(f.faq_status ?? '1') === '1')
    .map((f) => ({ id: n(f.id), question: String(f.faq_title ?? ''), answer: String(f.faq_desc ?? '') }));
}

/** WhatsApp number managed in the admin panel (old app: whatsapp_credentials → data.number) */
export async function getWhatsAppNumber(): Promise<string | null> {
  const r = await get<Raw>('whatsapp_credentials');
  return r?.data?.number ? String(r.data.number) : null;
}

export async function getCustomerCare(): Promise<string | null> {
  const r = await get<Raw>('customer_care_number');
  const d = r?.data as Raw | undefined;
  return d ? String(d.number ?? d.phone ?? d.customer_care_number ?? '') || null : null;
}

/* ── referral program (new endpoints, see api/src/services/referral.service.js) ─────────────── */

export type ReferralCommission = { id: number; order_number: string; order_amount: number; percent: number; amount: number; status_label: 'pending' | 'earned' | 'paid' | 'cancelled'; created_at: string };
export type ReferralData = {
  name: string;
  active: boolean;
  commission_percent: number;
  ref_code: string;
  ref_url: string;
  totals: { customers: number; purchases: number; earned: number; paid: number; pending: number };
  customers: { name: string; phone: string; joined_at: string; orders: number; spent: number }[];
  commissions: ReferralCommission[];
};

/** Partner's referral details; null for normal customers (they never see Refer & Earn). */
export async function getMyReferral(userId: number | string): Promise<ReferralData | null> {
  const res = await getNew<Raw>(`app/referral/${enc(uid(userId))}`);
  return (res?.data ?? null) as ReferralData | null;
}

/** A partner link / install referrer / typed code: counts the visit on the server. Throws when the code is not valid. */
export async function recordRefVisit(code: string, visitor_id: string, source: 'app' | 'install' | 'manual'): Promise<{ partner_name: string; attribution_days: number }> {
  const res = await postNew<Raw>('web/referral/visit', { code, visitor_id, source });
  return res.data as { partner_name: string; attribution_days: number };
}

/** Who shared a /r/{code} link: { valid, partner_name } */
export async function getRefInfo(code: string): Promise<{ valid: boolean; partner_name?: string }> {
  const res = await getNew<Raw>(`web/referral/code/${enc(code)}`);
  return (res?.data ?? { valid: false }) as { valid: boolean; partner_name?: string };
}

/** Partner invite form (/partner/join/{code}): who invited, the invited customer's name and phone hint. */
export type PartnerInvite = { valid: boolean; staff_name?: string; name?: string | null; phone_hint?: string | null; message?: string };
export async function getPartnerInvite(code: string): Promise<PartnerInvite> {
  const res = await getNew<Raw>(`web/referral/invite/${enc(code)}`);
  return (res?.data ?? { valid: false }) as PartnerInvite;
}
export async function applyPartner(code: string, body: { name: string; phone: string; email: string; city: string; state: string; occupation: string; message: string }): Promise<string> {
  const res = await postNew<Raw>(`web/referral/invite/${enc(code)}`, body);
  return String(res?.message ?? 'Request sent');
}

/** Pincode → city + state (India Post data through the new API). Null when it cannot be looked up. */
export async function lookupPincode(pin: string): Promise<{ found: boolean; city: string | null; state: string | null; areas: string[] } | null> {
  try {
    const r = await getNew<{ data?: { found: boolean; city: string | null; state: string | null; areas: string[] } }>(`/web/pincode/${pin}`);
    return r?.data ?? null;
  } catch {
    return null;
  }
}

/** New app update popup: is this build older than the store's latest / minimum version? */
export type AppUpdate = { update: boolean; force: boolean; latest: string | null; store_url: string | null; message: string };
export async function checkAppUpdate(): Promise<AppUpdate | null> {
  try {
    const res = await getNew<{ status: boolean; data: AppUpdate }>(`app/version?platform=${Platform.OS}&version=${encodeURIComponent(APP_VERSION)}`);
    return res?.status ? res.data : null;
  } catch {
    return null;
  }
}
