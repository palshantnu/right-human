/** Cart & wishlist for the logged-in website user (SearchController addtocart/qty/wish logic). */
import { AppError } from '../../utils/AppError.js';
import { first, insert, remove, select, update } from '../../utils/legacy/db.js';
import { num } from '../../utils/legacy/php.js';

const activeVariant = (vid) => first("select * from `product_variants` where `id` = ? and `variant_status` = 1 and `deleted_at` is null", [vid]);

export async function getCart(userId) {
  const rows = await select(
    'select `add_to_carts`.`id`, `add_to_carts`.`product_id`, `add_to_carts`.`variant_id`, `add_to_carts`.`quantity`, `add_to_carts`.`unit_price`, `add_to_carts`.`total_price`, `products`.`name`, `products`.`advance_amount`, `products`.`shipping_amt`, `product_variants`.`variant_name`, `product_variants`.`product_img`, `product_variants`.`mrp`, `product_variants`.`stock` from `add_to_carts` inner join `products` on `products`.`id` = `add_to_carts`.`product_id` inner join `product_variants` on `product_variants`.`id` = `add_to_carts`.`variant_id` where `add_to_carts`.`user_id` = ? order by `add_to_carts`.`id` desc',
    [userId],
  );
  const items = rows.map((r) => ({
    id: r.id,
    product_id: r.product_id,
    variant_id: r.variant_id,
    name: r.name,
    variant_name: r.variant_name,
    image: r.product_img,
    quantity: num(r.quantity),
    price: num(r.unit_price),
    mrp: num(r.mrp),
    total: num(r.total_price),
    stock: num(r.stock),
    advance_amount: num(r.advance_amount ?? 0),
    shipping: num(r.shipping_amt ?? 0),
  }));
  const subtotal = items.reduce((s, i) => s + i.total, 0);
  const shipping = items.reduce((s, i) => s + i.shipping, 0);
  const advance = items.reduce((s, i) => s + i.advance_amount * i.quantity, 0);
  return { items, count: items.reduce((s, i) => s + i.quantity, 0), subtotal, shipping, total: subtotal + shipping, advance };
}

export async function addToCart(userId, { variantId, staffId = null }) {
  const pv = await activeVariant(variantId);
  if (!pv) throw new AppError('Product not found', 404);
  if (!(num(pv.stock) > 1)) throw new AppError('Out of stock', 409);
  const existing = await first('select * from `add_to_carts` where `user_id` = ? and `product_id` = ? and `variant_id` = ?', [userId, pv.product_id, pv.id]);
  if (existing) {
    const qty = num(existing.quantity) + 1;
    await update('add_to_carts', { quantity: qty, total_price: num(pv.unit_price) * qty }, '`id` = ?', [existing.id]);
  } else {
    await insert('add_to_carts', { user_id: userId, product_id: pv.product_id, staff_id: staffId, variant_id: pv.id, quantity: '1', unit_price: pv.unit_price, total_price: pv.unit_price });
  }
  return getCart(userId);
}

export async function changeQuantity(userId, variantId, delta) {
  const row = await first('select * from `add_to_carts` where `user_id` = ? and `variant_id` = ?', [userId, variantId]);
  if (!row) throw new AppError('Item not in cart', 404);
  if (delta > 0) {
    const pv = await activeVariant(variantId);
    if (!pv) throw new AppError('Product not available', 409);
    const qty = num(row.quantity) + 1;
    if (qty > num(pv.stock)) throw new AppError('Not enough stock', 409);
    await update('add_to_carts', { quantity: qty, total_price: num(pv.unit_price) * qty }, '`id` = ?', [row.id]);
  } else if (num(row.quantity) > 1) {
    await update('add_to_carts', { quantity: num(row.quantity) - 1, total_price: num(row.total_price) - num(row.unit_price) }, '`id` = ?', [row.id]);
  } else {
    await remove('add_to_carts', '`id` = ?', [row.id]);
  }
  return getCart(userId);
}

export async function removeFromCart(userId, variantId) {
  await remove('add_to_carts', '`user_id` = ? and `variant_id` = ?', [userId, variantId]);
  return getCart(userId);
}

export async function getWishlist(userId) {
  const rows = await select(
    'select `add_to_wishlists`.`id`, `add_to_wishlists`.`product_id`, `add_to_wishlists`.`variant_id`, `products`.`name`, `product_variants`.`variant_name`, `product_variants`.`product_img`, `product_variants`.`mrp`, `product_variants`.`unit_price`, `product_variants`.`stock` from `add_to_wishlists` inner join `products` on `products`.`id` = `add_to_wishlists`.`product_id` inner join `product_variants` on `product_variants`.`id` = `add_to_wishlists`.`variant_id` where `add_to_wishlists`.`user_id` = ? order by `add_to_wishlists`.`id` desc',
    [userId],
  );
  return rows.map((r) => ({ id: r.id, product_id: r.product_id, variant_id: r.variant_id, name: r.name, variant_name: r.variant_name, image: r.product_img, price: num(r.unit_price), mrp: num(r.mrp), stock: num(r.stock) }));
}

export async function addToWishlist(userId, variantId) {
  const pv = await first('select * from `product_variants` where `id` = ?', [variantId]);
  if (!pv) throw new AppError('Product not found', 404);
  const exists = await first('select `id` from `add_to_wishlists` where `user_id` = ? and `variant_id` = ?', [userId, variantId]);
  if (!exists) await insert('add_to_wishlists', { user_id: userId, product_id: pv.product_id, variant_id: pv.id, wishexist: 'true' });
  return getWishlist(userId);
}

export async function removeFromWishlist(userId, variantId) {
  await remove('add_to_wishlists', '`user_id` = ? and `variant_id` = ?', [userId, variantId]);
  return getWishlist(userId);
}
