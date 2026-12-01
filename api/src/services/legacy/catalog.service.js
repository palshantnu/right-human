/** Product list builders from AppController (newArrival, featureProduct, similarProducts, …). */
import { AppError } from '../../utils/AppError.js';
import { exists, first, select } from '../../utils/legacy/db.js';
import { div, looseEq, num, PhpError, round, truthy } from '../../utils/legacy/php.js';
import { findOrFail } from './common.js';

const ACTIVE_VARIANT = "select * from `product_variants` where `product_id` = ? and `variant_status` = '1'";
export const activeVariant = (productId) => first(ACTIVE_VARIANT, [productId]);

export const cartExists = (userId, productId, variantId) =>
  exists('select * from `add_to_carts` where `user_id` = ? and `product_id` = ? and `variant_id` = ?', [userId, productId, variantId]);
export const wishExists = (userId, productId, variantId) =>
  exists('select * from `add_to_wishlists` where `user_id` = ? and `product_id` = ? and `variant_id` = ?', [userId, productId, variantId]);

/** round(($mrp - $unit_price) * 100 / $mrp, 2) */
export const discountOf = (v) => round(div((num(v.mrp) - num(v.unit_price)) * 100, v.mrp), 2);

/**
 * PHP precedence bug kept on purpose: `($mrp ?? null - $unit ?? null) * 100 / ($mrp ?? null)`
 * evaluates to mrp*100/mrp (100) — or a division error when mrp is null/0.
 */
const quirkyDiscount = (v) => round(div(num(v.mrp ?? -num(v.unit_price)) * 100, v.mrp), 2);

const PRODUCTS_SOFT = '`products`.`deleted_at` is null';

/** newArrival($user_id) / allProducts($user_id) */
export async function newArrivals(userId, { all = false } = {}) {
  const products = await select(
    `select \`id\`, \`name\`, \`currency\`, \`advance_amount\` from \`products\` where \`product_status\` = '1' and ${PRODUCTS_SOFT} order by \`id\` desc${all ? '' : ' limit 10'}`,
  );
  const data = [];
  for (const p of products) {
    const v = await activeVariant(p.id);
    if (!v) continue;
    data.push({
      ...(all ? { allproduct: 1 } : {}),
      id: p.id,
      name: p.name,
      currency: p.currency,
      image: v.product_img ?? null,
      variant_id: v.id ?? null,
      variant_name: v.variant_name ?? null,
      selling_price: v.unit_price ?? null,
      mrp: v.mrp ?? null,
      advance_amount: p.advance_amount ?? null,
      discount: quirkyDiscount(v),
      cartexist: truthy(userId) ? await cartExists(userId, p.id, v.id) : '',
      wishexist: truthy(userId) ? await wishExists(userId, p.id, v.id) : '',
    });
  }
  return { data, success: true };
}

/** featureProduct / bestProduct (home rails, 10 items) */
export async function flaggedProducts(flag, userId) {
  const products = await select(
    `select * from \`products\` where \`product_status\` = '1' and \`${flag}\` = 1 and ${PRODUCTS_SOFT} order by \`id\` desc limit 10`,
  );
  const out = [];
  for (const p of products) {
    const v = await activeVariant(p.id);
    if (v === null) continue;
    const base = { id: p.id, name: p.name, currency: p.currency };
    const discount = v.mrp !== null && v.unit_price !== null ? discountOf(v) : null;
    const cart = truthy(userId) ? await cartExists(userId, p.id, v.id) : '';
    const wish = truthy(userId) ? await wishExists(userId, p.id, v.id) : '';
    if (flag === 'featured') {
      out.push({ ...base, image: v.product_img ?? null, variant_id: v.id ?? null, variant_name: v.variant_name ?? null, selling_price: v.unit_price ?? null, mrp: v.mrp ?? null, stock: v.stock ?? null, advance_amount: p.advance_amount ?? null, discount, cartexist: cart, wishexist: wish });
    } else {
      out.push({ ...base, advance_amount: p.advance_amount, image: v.product_img ?? null, variant_id: v.id ?? null, variant_name: v.variant_name ?? null, selling_price: v.unit_price ?? null, mrp: v.mrp ?? null, stock: v.stock ?? null, discount, cartexist: cart, wishexist: wish });
    }
  }
  return out;
}

/** todaydealProduct (home, 10, with advance_amount) and viewalltodaydealProduct (all, no advance_amount) */
export async function todayDeals(userId, { all = false } = {}) {
  const products = await select(
    `select * from \`products\` where \`product_status\` = '1' and \`today_deal\` = 1 and ${PRODUCTS_SOFT} order by \`id\` desc${all ? '' : ' limit 10'}`,
  );
  const out = [];
  for (const p of products) {
    const v = await activeVariant(p.id);
    if (!v) continue;
    const item = {
      id: p.id,
      name: p.name,
      currency: p.currency,
      ...(all ? {} : { advance_amount: p.advance_amount }),
      image: v.product_img ?? null,
      variant_id: v.id ?? null,
      variant_name: v.variant_name ?? null,
      selling_price: v.unit_price ?? null,
      mrp: v.mrp ?? null,
      stock: v.mrp ?? null,
      discount: 0,
      cartexist: false,
      wishexist: false,
    };
    if (v.mrp !== null && v.unit_price !== null) item.discount = discountOf(v);
    if (truthy(userId)) {
      item.cartexist = await cartExists(userId, p.id, v.id);
      item.wishexist = await wishExists(userId, p.id, v.id);
    }
    out.push(item);
  }
  return out;
}

/** viewallfeatureProduct / viewallbestProduct: every product must have an active variant (else PHP error) */
export async function viewAllFlagged(flag, id) {
  const products = await select(`select * from \`products\` where \`product_status\` = '1' and \`${flag}\` = 1 and ${PRODUCTS_SOFT} order by \`id\` desc`);
  const out = [];
  for (const p of products) {
    const v = await activeVariant(p.id);
    if (!v) throw new PhpError('Attempt to read property "product_img" on null');
    out.push({
      id: p.id,
      name: p.name,
      currency: p.currency,
      image: v.product_img,
      variant_id: v.id,
      variant_name: v.variant_name,
      selling_price: v.unit_price,
      mrp: v.mrp,
      stock: v.mrp,
      discount: round(div((num(v.mrp) - num(v.unit_price)) * 100, v.mrp), 2),
      cartexist: truthy(id) ? await cartExists(id, p.id, v.id) : '',
      wishexist: truthy(id) ? await wishExists(id, p.id, v.id) : '',
    });
  }
  return out;
}

/** viewallnewArrival */
export async function viewAllNewArrivals(id) {
  const products = await select(`select \`id\`, \`name\`, \`currency\` from \`products\` where \`product_status\` = '1' and ${PRODUCTS_SOFT} order by \`id\` desc limit 10`);
  const data = [];
  for (const p of products) {
    const v = await activeVariant(p.id);
    if (!v) continue;
    const item = { id: p.id, name: p.name, currency: p.currency, image: v.product_img, variant_id: v.id, variant_name: v.variant_name, selling_price: v.unit_price, mrp: v.mrp, discount: 0, cartexist: false, wishexist: false };
    if (v.mrp !== null && v.unit_price !== null) item.discount = discountOf(v);
    if (truthy(id)) {
      item.cartexist = await cartExists(id, p.id, v.id);
      item.wishexist = await wishExists(id, p.id, v.id);
    }
    data.push(item);
  }
  return { data, success: true };
}

const CHAIN = ['child_sub_cat_id', 'childcat_id', 'sub_sub_cat_id', 'sub_cat_id', 'cat_id'];

/** Shared category chain of similarProduct / similarProducts (DB::table, no soft-delete filter) */
async function siblings(prod) {
  const col = CHAIN.find((c) => !looseEq(prod[c], 0));
  if (!col) throw new PhpError('Undefined variable $products');
  return select(
    `select * from \`products\` where exists (select 1 from \`product_variants\` where product_variants.product_id = products.id) and \`products\`.\`id\` != ? and \`products\`.\`${col}\` = ? and \`products\`.\`product_status\` = '1' order by \`products\`.\`id\` desc`,
    [prod.id, prod[col]],
  );
}

/** similarProduct($pid) → raw product rows */
export async function similarProductRows(pid) {
  const prod = await findOrFail('products', 'Product', pid, { softDeletes: true });
  return siblings(prod);
}

/** similarProducts($pid, $user_id) */
export async function similarProducts(pid, userId) {
  const prod = await findOrFail('products', 'Product', pid, { softDeletes: true });
  const rows = await siblings(prod);
  const out = [];
  for (const row of rows) {
    const item = { advance_amount: prod.advance_amount, id: row.id, name: row.name, currency: row.currency };
    const v = await activeVariant(row.id);
    if (v) {
      Object.assign(item, { image: v.product_img, variant_id: v.id, variant_name: v.variant_name, selling_price: v.unit_price, mrp: v.mrp, discount: discountOf(v) });
    } else {
      Object.assign(item, { image: '', variant_id: '', variant_name: '', selling_price: '', mrp: '', discount: '' });
    }
    if (!looseEq(userId, 0)) {
      item.cartexist = await cartExists(userId, row.id, v?.id ?? null);
      item.wishexist = await wishExists(userId, row.id, v?.id ?? null);
    } else {
      item.cartexist = '';
      item.wishexist = '';
    }
    out.push(item);
  }
  return out;
}

const VARIANT_SOFT = '`product_variants`.`deleted_at` is null';

/** attributeProduct($id, $pid, $attribute_id) */
export async function attributeProduct(id, pid) {
  const attrs = await select(`select distinct \`attribute_id\` from \`product_variants\` where \`product_id\` = ? and \`variant_status\` = 1 and ${VARIANT_SOFT}`, [pid]);
  const out = [];
  for (const a of attrs) {
    const attri = await findOrFail('attributes', 'Attribute', a.attribute_id, { softDeletes: true });
    const pa = await first(`select * from \`product_variants\` where \`product_id\` = ? and \`variant_status\` = 1 and \`attribute_id\` = ? and ${VARIANT_SOFT}`, [pid, a.attribute_id]);
    if (!pa) throw new PhpError('Attempt to read property "id" on null');
    out.push({
      id: a.attribute_id,
      attribute_key: attri.attribute_key,
      attribute_value: attri.attribute_value,
      variant_id: pa.id,
      color_id: looseEq(pa.color, '') ? 0 : pa.color,
      active_attribute: looseEq(id, pa.id) ? 1 : 0,
      active_color_variant: attri.attribute_value,
    });
  }
  return out;
}

/** colorProduct($id, $pid, $color_id) */
export async function colorProduct(id, pid, colorId) {
  const colors = await select(`select distinct \`color\` from \`product_variants\` where \`product_id\` = ? and \`variant_status\` = 1 and ${VARIANT_SOFT}`, [pid]);
  const out = [];
  for (const c of colors) {
    const img = c.color === null
      ? await first(`select * from \`product_variants\` where \`product_id\` = ? and \`variant_status\` = 1 and \`color\` is null and ${VARIANT_SOFT}`, [pid])
      : await first(`select * from \`product_variants\` where \`product_id\` = ? and \`variant_status\` = 1 and \`color\` = ? and ${VARIANT_SOFT}`, [pid, c.color]);
    if (!img) throw new PhpError('Attempt to read property "product_img" on null');
    out.push({
      id: c.color,
      images: img.product_img,
      attribute_id: looseEq(img.attribute_id, '') ? 0 : img.attribute_id,
      variant_id: img.id,
      active_color: looseEq(colorId, img.color) ? 1 : 0,
      active_variant_color: '',
    });
  }
  return out;
}

/** categoryProduct($user_id, $category_id) */
export async function categoryProduct(userId, categoryId) {
  const products = await select(`select * from \`products\` where \`product_status\` = '1' and \`cat_id\` = ? and ${PRODUCTS_SOFT} order by \`id\` desc limit 10`, [categoryId]);
  const out = [];
  for (const p of products) {
    const v = await activeVariant(p.id);
    if (!v) throw new PhpError('Attempt to read property "product_img" on null');
    const loggedIn = !looseEq(userId, '0');
    out.push({
      id: p.id,
      name: p.name,
      currency: p.currency,
      image: v.product_img,
      variant_id: v.id,
      variant_name: v.variant_name,
      selling_price: v.unit_price,
      mrp: v.mrp,
      stock: v.mrp,
      discount: round(div((num(v.mrp) - num(v.unit_price)) * 100, v.mrp), 2),
      cartexist: loggedIn ? await cartExists(userId, p.id, v.id) : '',
      wishexist: loggedIn ? await wishExists(userId, p.id, v.id) : '',
    });
  }
  return out;
}

/** categorywise($section_id) → Product models */
export function categorywiseRows(sectionId) {
  return select(
    `select * from \`products\` where exists (select 1 from \`product_variants\` where product_variants.product_id = products.id) and \`products\`.\`product_status\` = '1' and \`products\`.\`cat_id\` = ? and ${PRODUCTS_SOFT} order by \`products\`.\`id\` desc`,
    [sectionId],
  );
}

export { AppError };
