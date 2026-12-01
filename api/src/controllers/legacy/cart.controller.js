/** AppController: cart & wishlist endpoints */
import { input } from '../../middlewares/legacyInput.js';
import { cartData, cartTotal, wishlistData } from '../../services/legacy/cart.service.js';
import { exists, first, insert, remove, update } from '../../utils/legacy/db.js';
import { num, PhpError } from '../../utils/legacy/php.js';

const userExists = (id) => exists('select * from `users` where `id` = ? and `users`.`deleted_at` is null', [id]);
const variantExists = (vid, activeOnly) =>
  exists(`select * from \`product_variants\` where \`id\` = ?${activeOnly ? ' and `variant_status` = 1' : ''}`, [vid]);
const activeVariant = (vid) => first('select * from `product_variants` where `id` = ? and `variant_status` = 1', [vid]);
const cartRow = (u, p, v) => first('select * from `add_to_carts` where `user_id` = ? and `product_id` = ? and `variant_id` = ?', [u, p, v]);
const CART_WHERE = '`user_id` = ? and `product_id` = ? and `variant_id` = ?';

function ids(req) {
  return { pid: input(req, 'product_id'), vid: input(req, 'variant_id'), userId: input(req, 'user_id') };
}

/** POST /api/addtocart */
export async function addToCart(req, res) {
  const { pid, vid, userId } = ids(req);
  const fail = (message) => res.json({ status: false, message, cartdata: [], carttotal: [] });
  if (!(await variantExists(vid, true))) return fail('product not found');
  const pv = await activeVariant(vid);
  if (!(num(pv.stock) > 1)) return fail('out of stock');
  if (!(await userExists(userId))) return fail('userid not valid');

  const existing = await cartRow(userId, pid, vid);
  if (existing) {
    const qty = num(existing.quantity) + 1;
    await update('add_to_carts', { quantity: qty, total_price: num(pv.unit_price) * qty }, CART_WHERE, [userId, pid, vid]);
  } else {
    await insert('add_to_carts', { user_id: userId, product_id: pid, staff_id: input(req, 'staff_id'), variant_id: vid, quantity: '1', unit_price: pv.unit_price, total_price: pv.unit_price });
  }
  return res.json({ status: true, message: 'add to cart successfully', cartdata: await cartData(userId), carttotal: await cartTotal(userId) });
}

async function changeQty(req, res, direction) {
  const { pid, vid, userId } = ids(req);
  const empty = { quantity: '', total_cart_price: '', product_total_price: '' };
  if (!(await variantExists(vid, false))) return res.json({ status: '0', message: 'product not found', ...empty });
  const pv = await activeVariant(vid);
  if (!(await userExists(userId))) return res.json({ status: '0', message: 'userid not valid', ...empty });

  const existing = await cartRow(userId, pid, vid);
  if (existing) {
    if (direction > 0) {
      if (!pv) throw new PhpError('Attempt to read property "unit_price" on null');
      const qty = num(existing.quantity) + 1;
      await update('add_to_carts', { quantity: qty, total_price: num(pv.unit_price) * qty }, CART_WHERE, [userId, pid, vid]);
    } else if (num(existing.quantity) >= 1) {
      await update('add_to_carts', { quantity: num(existing.quantity) - 1, total_price: num(existing.total_price) - num(existing.unit_price) }, CART_WHERE, [userId, pid, vid]);
    }
  }
  const carttotal = await cartTotal(userId);
  const row = await cartRow(userId, pid, vid);
  if (!row) throw new PhpError('Attempt to read property "quantity" on null');
  return res.json({ status: '1', message: direction > 0 ? 'add qty' : 'remove qty', quantity: row.quantity, total_cart_price: carttotal, product_total_price: row.total_price });
}

/** POST /api/addqtytocart */
export const addQtyToCart = (req, res) => changeQty(req, res, 1);
/** POST /api/removeqtycart */
export const removeQtyCart = (req, res) => changeQty(req, res, -1);

/** POST /api/removefromcart */
export async function removeFromCart(req, res) {
  const { pid, vid, userId } = ids(req);
  if (!(await variantExists(vid, false))) return res.json({ status: false, message: 'product variant not found', cartdata: [], carttotal: [] });
  if (!(await userExists(userId))) return res.json({ status: true, message: 'user id not exist', cartdata: [], carttotal: [] });
  if (await cartRow(userId, pid, vid)) await remove('add_to_carts', CART_WHERE, [userId, pid, vid]);
  return res.json({ status: true, message: 'remove cart', cartdata: await cartData(userId), carttotal: await cartTotal(userId) });
}

/** POST /api/addtowish */
export async function addToWish(req, res) {
  const { pid, vid, userId } = ids(req);
  if (!(await variantExists(vid, false))) return res.json({ status: '0', message: 'product variant not exist', wishdata: [] });
  if (!(await userExists(userId))) return res.json({ status: '0', message: 'user id not exist', wishdata: [] });
  if (await exists('select * from `add_to_wishlists` where `user_id` = ? and `product_id` = ? and `variant_id` = ?', [userId, pid, vid])) {
    return res.json({ status: '0', message: 'product already in wishlist', wishdata: [] });
  }
  await insert('add_to_wishlists', { user_id: userId, product_id: pid, variant_id: vid, wishexist: 'true' });
  return res.json({ status: '1', message: 'product added in wishlist', wishdata: await wishlistData(userId) });
}

/** POST /api/removefromwish */
export async function removeFromWish(req, res) {
  const { pid, vid, userId } = ids(req);
  if (!(await variantExists(vid, false))) return res.json({ status: '0', message: 'product variant not exist', wishdata: [] });
  if (!(await userExists(userId))) return res.json({ status: '0', message: 'user id not exist', wishdata: [] });
  if (await first('select * from `add_to_wishlists` where `user_id` = ? and `product_id` = ? and `variant_id` = ?', [userId, pid, vid])) {
    await remove('add_to_wishlists', CART_WHERE, [userId, pid, vid]);
  }
  return res.json({ status: '1', message: 'product remove from wishlist', wishdata: await wishlistData(userId) });
}

/** GET /api/cartData/{id} */
export async function cartDataRoute(req, res) {
  return res.json(await cartData(req.params.id));
}

/** GET /api/wishlistData/{id} */
export async function wishlistDataRoute(req, res) {
  return res.json(await wishlistData(req.params.id));
}

/** GET /api/cartTotal/{id} — Laravel returned the bare scalar as text/html */
export async function cartTotalRoute(req, res) {
  return res.type('text/html').send(String(await cartTotal(req.params.id)));
}
