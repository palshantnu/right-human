/** AppController::cartData / wishlistData / cartTotal / userData / mobiluserData */
import { exists, first, select, sum } from '../../utils/legacy/db.js';
import { looseEq, num, PhpError } from '../../utils/legacy/php.js';
import { findOrFail } from './common.js';

export async function cartData(userId) {
  const rows = await select(
    'select `add_to_carts`.*, `products`.`advance_amount`, `products`.`name` as `name`, `products`.`currency`, `product_variants`.`variant_name`, `product_variants`.`variant_name`, `product_variants`.`stock` as `variant_stock`, `product_variants`.`product_img` as `image`, `product_variants`.`mrp`, `product_variants`.`unit_price` as `selling_price` from `add_to_carts` inner join `products` on `products`.`id` = `add_to_carts`.`product_id` inner join `product_variants` on `product_variants`.`id` = `add_to_carts`.`variant_id` where `add_to_carts`.`user_id` = ?',
    [userId],
  );
  let shipping = 0;
  for (const cart of rows) {
    const product = await first('select * from `products` where `id` = ? and `products`.`deleted_at` is null', [cart.product_id]);
    shipping += num(product?.shipping_amt ?? null);
  }
  return { status: true, data: rows, shipping_charge: shipping };
}

export async function wishlistData(userId) {
  const rows = await select(
    'select `add_to_wishlists`.*, `products`.`name` as `name`, `products`.`currency`, `product_variants`.`variant_name`, `product_variants`.`variant_name`, `product_variants`.`stock` as `variant_stock`, `product_variants`.`product_img` as `image`, `product_variants`.`mrp`, `product_variants`.`unit_price` as `selling_price` from `add_to_wishlists` inner join `products` on `products`.`id` = `add_to_wishlists`.`product_id` inner join `product_variants` on `product_variants`.`id` = `add_to_wishlists`.`variant_id` where `add_to_wishlists`.`user_id` = ?',
    [userId],
  );
  return { status: true, data: rows };
}

export function cartTotal(userId) {
  return sum("select sum(`total_price`) as aggregate from `add_to_carts` where `user_id` = ? and `status` = '1'", [userId]);
}

async function walletBalance(userId) {
  if (!(await exists('select * from `user_wallets` where `user_id` = ?', [userId]))) return 0;
  const cr = await sum('select sum(`amount`) as aggregate from `user_wallets` where `user_id` = ? and `amount_cr` = 1', [userId]);
  const dr = await sum('select sum(`amount`) as aggregate from `user_wallets` where `user_id` = ? and `amount_dr` = 1', [userId]);
  return num(cr) - num(dr);
}

const userPayload = (user, amount) => ({
  user_id: user.id,
  mlmuserid: user.referalmlmuniqueid,
  user_name: user.name,
  user_phone: user.phone,
  user_mail: user.email,
  user_wallet: amount,
  mlmstatus: looseEq(user.referalmlmuniqueid, '') ? 'FALSE' : 'TRUE',
});

/** userData(): uses the authenticated User model (soft deletes respected) */
export async function userData(userId) {
  const amount = await walletBalance(userId);
  const user = await findOrFail('users', 'User', userId, { softDeletes: true });
  return userPayload(user, amount);
}

/** mobiluserData(): DB::table('users') (no soft-delete filter); missing user → PHP error */
export async function mobileUserData(userId) {
  const amount = await walletBalance(userId);
  const user = await first('select * from `users` where `id` = ?', [userId]);
  if (!user) throw new PhpError('Attempt to read property "id" on null');
  return userPayload(user, amount);
}
