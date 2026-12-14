/**
 * Tools the AI may call. Every fact the AI gives (products, prices, stock, specs, orders) comes
 * from here, read from the database by fixed queries (the AI never writes SQL). Order tools only
 * ever see the logged-in customer's own orders (ctx.userId from the verified token).
 */
import { config } from '../../config/env.js';
import { first, select } from '../../utils/legacy/db.js';
import { num } from '../../utils/legacy/php.js';
import * as knowledge from './knowledge.service.js';

const SITE = () => config.websiteUrl;
const productUrl = (variantId) => `${SITE()}/product/show/${variantId}`;
const imageUrl = (img) => (!img ? null : /^https?:/i.test(img) ? img : `${config.legacy.appUrl}/public/product/images1/${encodeURIComponent(img)}`);
const stockLabel = (stock) => (num(stock) > 0 ? 'in_stock' : 'out_of_stock');

// ---- product catalogue cache (132 products today; refreshed every minute) ----
let catalog = { at: 0, items: [] };
async function products() {
  if (Date.now() - catalog.at < 60_000) return catalog.items;
  const rows = await select(
    "select p.`id`, p.`name`, p.`description`, p.`advance_amount`, p.`currency`, s.`section_name` as category, s.`section_slug` as category_slug from `products` p left join `manage_sections` s on s.`id` = p.`cat_id` where p.`product_status` = '1' and p.`deleted_at` is null",
  );
  const variants = await select("select `id`, `product_id`, `variant_name`, `unit_price`, `mrp`, `stock`, `product_img` from `product_variants` where `variant_status` = '1' order by `id` asc");
  const byProduct = new Map();
  for (const v of variants) {
    if (!byProduct.has(v.product_id)) byProduct.set(v.product_id, []);
    byProduct.get(v.product_id).push(v);
  }
  const items = [];
  for (const p of rows) {
    const vs = byProduct.get(p.id);
    if (!vs?.length) continue;
    const text = knowledge.toText(p.description).slice(0, 600);
    items.push({ p, v: vs[0], variants: vs, text, hay: `${p.name} ${p.category ?? ''}`.toLowerCase(), body: text.toLowerCase() });
  }
  catalog = { at: Date.now(), items };
  return items;
}

/** product card sent to the client (and given to the AI) */
export function card({ p, v }) {
  return {
    variant_id: v.id,
    name: p.name,
    category: p.category ?? null,
    price: num(v.unit_price),
    mrp: num(v.mrp),
    currency: p.currency || '₹',
    advance_amount: p.advance_amount ? num(p.advance_amount) : 0,
    stock: stockLabel(v.stock),
    image: v.product_img || null,
    image_url: imageUrl(v.product_img),
    url: productUrl(v.id),
  };
}

const STOP = new Set(['the', 'for', 'and', 'with', 'machine', 'machines', 'a', 'an', 'of', 'to', 'in', 'me', 'ke', 'ki', 'ka', 'liye', 'chahiye']);

async function searchProducts({ query = '', min_price, max_price, limit = 6 }) {
  const all = await products();
  const words = String(query).toLowerCase().split(/[^a-z0-9ऀ-ॿ]+/).filter((w) => w.length > 1 && !STOP.has(w));
  const scored = [];
  for (const it of all) {
    const price = num(it.v.unit_price);
    if (min_price != null && price < Number(min_price)) continue;
    if (max_price != null && price > Number(max_price)) continue;
    let score = words.length ? 0 : 1;
    const phrase = words.join(' ');
    if (words.length > 1 && it.hay.includes(phrase)) score += 5;
    for (const w of words) {
      if (it.hay.includes(w)) score += 3;
      else if (it.body.includes(w)) score += 1;
    }
    if (score > 0) scored.push({ it, score });
  }
  scored.sort((a, b) => b.score - a.score || num(a.it.v.unit_price) - num(b.it.v.unit_price));
  const top = scored.slice(0, Math.min(10, Math.max(1, Number(limit) || 6)));
  return {
    count: top.length,
    products: top.map(({ it }) => ({ ...card(it), summary: it.text.slice(0, 240) })),
    note: top.length ? undefined : 'No matching products. Try other words, or call list_categories.',
  };
}

/** Short card for the product the customer is looking at (page context), or null if it is not for sale. */
export async function productBrief(variantId) {
  const id = Number(variantId);
  if (!Number.isInteger(id) || id <= 0) return null;
  const all = await products();
  const it = all.find((x) => x.variants.some((v) => v.id === id));
  if (!it) return null;
  return card({ p: it.p, v: it.variants.find((x) => x.id === id) });
}

async function getProduct({ variant_id }) {
  const all = await products();
  const it = all.find((x) => x.variants.some((v) => v.id === Number(variant_id)));
  if (!it) return { error: 'Product not found or not for sale.' };
  const v = it.variants.find((x) => x.id === Number(variant_id));
  const full = await first('select `specification_keys`, `specification_values`, `description` from `products` where `id` = ?', [it.p.id]);
  const vrow = await first('select `specifications`, `descriptions` from `product_variants` where `id` = ?', [v.id]);
  let specs = [];
  try {
    const k = JSON.parse(full?.specification_keys || '[]');
    const val = JSON.parse(full?.specification_values || '[]');
    if (Array.isArray(k)) specs = k.map((key, i) => ({ name: knowledge.toText(key), value: knowledge.toText(val?.[i]) })).filter((s) => s.name);
  } catch {
    /* old rows store plain text */
  }
  return {
    ...card({ p: it.p, v }),
    description: knowledge.toText(full?.description).slice(0, 2500),
    variant_details: knowledge.toText(vrow?.descriptions || vrow?.specifications).slice(0, 1500) || undefined,
    specifications: specs.length ? specs : undefined,
    other_variants: it.variants.filter((x) => x.id !== v.id).map((x) => ({ variant_id: x.id, name: x.variant_name, price: num(x.unit_price), stock: stockLabel(x.stock) })),
  };
}

async function listCategories() {
  const all = await products();
  const counts = new Map();
  for (const it of all) {
    const key = it.p.category || 'Other';
    const c = counts.get(key) ?? { name: key, url: it.p.category_slug ? `${SITE()}/products/${it.p.category_slug}` : null, products: 0, from_price: Infinity };
    c.products += 1;
    c.from_price = Math.min(c.from_price, num(it.v.unit_price));
    counts.set(key, c);
  }
  return { categories: [...counts.values()] };
}

const ORDER_STATUS = { 0: 'Pending', 1: 'Order placed', 2: 'Ready to ship', 3: 'Delivered', 4: 'Cancelled', 5: 'Completed' };
const PAYMENT_STATUS = { 0: 'Not paid', 1: 'Paid', 2: 'Partly paid' };

async function myOrders(ctx, { limit = 5 }) {
  if (!ctx.userId) return { error: 'login_required' };
  const rows = await select(
    'select d.`id`, o.`order_number`, d.`product_name`, d.`variant_id`, d.`quantity`, d.`unit_price`, d.`order_status`, o.`payment_type`, o.`payment_status`, o.`grand_total`, o.`created_at` from `order_details` d inner join `orders` o on o.`id` = d.`order_id` where d.`user_id` = ? order by d.`id` desc limit ?',
    [ctx.userId, Math.min(10, Math.max(1, Number(limit) || 5))],
  );
  return {
    orders: rows.map((r) => ({
      order_item_id: r.id,
      order_number: r.order_number,
      product: r.product_name,
      quantity: num(r.quantity),
      price: num(r.unit_price),
      status: ORDER_STATUS[r.order_status] ?? 'Pending',
      payment: `${r.payment_type ?? ''} ${PAYMENT_STATUS[r.payment_status] ?? ''}`.trim(),
      ordered_on: r.created_at ? new Date(r.created_at).toISOString().slice(0, 10) : null,
      url: `${SITE()}/user/dashboard`,
    })),
    note: rows.length ? undefined : 'This customer has no orders yet.',
  };
}

async function getOrder(ctx, { order_item_id }) {
  if (!ctx.userId) return { error: 'login_required' };
  const d = await first(
    'select d.`id`, d.`order_id`, d.`product_name`, d.`variant_name`, d.`quantity`, d.`unit_price`, d.`order_status`, d.`tracking_id`, o.`order_number`, o.`payment_type`, o.`payment_status`, o.`grand_total`, o.`partial_amount`, o.`remaining_amount`, o.`track_link`, o.`order_status_msg`, o.`created_at` from `order_details` d inner join `orders` o on o.`id` = d.`order_id` where d.`id` = ? and d.`user_id` = ?',
    [Number(order_item_id) || 0, ctx.userId],
  );
  if (!d) return { error: 'Order not found for this customer.' };
  return {
    order_item_id: d.id,
    order_number: d.order_number,
    product: d.product_name,
    variant: d.variant_name,
    quantity: num(d.quantity),
    price: num(d.unit_price),
    order_total: num(d.grand_total),
    paid_advance: d.partial_amount ? num(d.partial_amount) : undefined,
    remaining_amount: d.remaining_amount ? num(d.remaining_amount) : undefined,
    status: ORDER_STATUS[d.order_status] ?? 'Pending',
    status_message: d.order_status_msg || undefined,
    payment: `${d.payment_type ?? ''} ${PAYMENT_STATUS[d.payment_status] ?? ''}`.trim(),
    tracking_id: d.tracking_id || undefined,
    tracking_link: d.track_link || undefined,
    ordered_on: d.created_at ? new Date(d.created_at).toISOString().slice(0, 10) : null,
    url: `${SITE()}/user/dashboard`,
    note: 'No delivery date is stored. Do not promise one; offer the team on WhatsApp for delivery timing.',
  };
}

const DEFS = {
  search_products: {
    description:
      'Search the Right Human catalogue (machines, kits, raw material). Use short English keywords as in product names, e.g. "ice candy", "pouch filling", "sealer", "water plant", "capping". Optional price range in rupees. Returns real prices, stock and links.',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'keywords; empty string lists everything (cheapest first)' },
        min_price: { type: ['number', 'null'], description: 'rupees, or null' },
        max_price: { type: ['number', 'null'], description: 'rupees, or null' },
        limit: { type: ['integer', 'null'], description: '1-10, default 6' },
      },
      required: ['query', 'min_price', 'max_price', 'limit'],
      additionalProperties: false,
    },
    run: (_ctx, a) => searchProducts({ ...a, min_price: a.min_price ?? undefined, max_price: a.max_price ?? undefined }),
  },
  get_product: {
    description: 'Full details of one product: description, specifications, variants, price, advance amount, stock, link.',
    parameters: { type: 'object', properties: { variant_id: { type: 'integer' } }, required: ['variant_id'], additionalProperties: false },
    run: (_ctx, a) => getProduct(a),
  },
  list_categories: {
    description: 'All product categories with how many products and the lowest price in each.',
    parameters: { type: 'object', properties: {}, required: [], additionalProperties: false },
    run: () => listCategories(),
  },
  search_knowledge: {
    description: 'Search approved Right Human help articles: FAQ, policies (refund, return, privacy, terms), contact details, business guides.',
    parameters: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'], additionalProperties: false },
    run: async (_ctx, a) => {
      const results = await knowledge.search(a.query, 4);
      return results.length ? { results } : { results: [], note: 'Nothing approved on this topic. Say you are not sure and offer the team on WhatsApp.' };
    },
  },
  get_my_orders: {
    description: "The logged-in customer's latest orders (one row per ordered item).",
    parameters: { type: 'object', properties: { limit: { type: ['integer', 'null'], description: '1-10, default 5' } }, required: ['limit'], additionalProperties: false },
    run: (ctx, a) => myOrders(ctx, a),
  },
  get_order: {
    description: "Details of one of the logged-in customer's ordered items (use order_item_id from get_my_orders).",
    parameters: { type: 'object', properties: { order_item_id: { type: 'integer' } }, required: ['order_item_id'], additionalProperties: false },
    run: (ctx, a) => getOrder(ctx, a),
  },
};

/** OpenAI Responses API function definitions for a feature. */
export const definitions = (names) =>
  names.map((name) => ({ type: 'function', name, description: DEFS[name].description, parameters: DEFS[name].parameters, strict: true }));

/** Run a tool the model asked for. Only tools allowed for the feature can run. */
export async function run(name, args, ctx, allowed) {
  if (!allowed.includes(name) || !DEFS[name]) return { error: `Tool ${name} is not available.` };
  try {
    return await DEFS[name].run(ctx, args ?? {});
  } catch (err) {
    return { error: 'Lookup failed. Tell the customer you could not check this right now.', detail: String(err?.message ?? err).slice(0, 120) };
  }
}

export { searchProducts };
