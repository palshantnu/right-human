/** Customer account (UserController index/order/vieworder/cancelorder, FrontendController memberstore). */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { config } from '../../config/env.js';
import { AppError } from '../../utils/AppError.js';
import { count, exists, first, insert, select, sum, update } from '../../utils/legacy/db.js';
import { now, num, padLeft, rand } from '../../utils/legacy/php.js';
import { hashPassword } from '../../utils/password.js';

const ORDER_STATUS = { 0: 'Pending', 1: 'Order placed', 2: 'Ready to ship', 3: 'Delivered', 4: 'Cancelled', 5: 'Completed' };

export async function orders(userId, { page = 1, perPage = 10 } = {}) {
  const offset = (Math.max(1, page) - 1) * perPage;
  const rows = await select(
    'select `order_details`.`id`, `order_details`.`order_id`, `orders`.`order_number`, `order_details`.`product_name`, `order_details`.`variant_name`, `order_details`.`variant_id`, `order_details`.`quantity`, `order_details`.`unit_price`, `order_details`.`order_status`, `order_details`.`tracking_id`, `order_details`.`product_img`, `orders`.`payment_type`, `orders`.`payment_status`, `orders`.`grand_total`, `orders`.`created_at`, `product_variants`.`pdf` from `order_details` inner join `orders` on `order_details`.`order_id` = `orders`.`id` left join `product_variants` on `product_variants`.`id` = `order_details`.`variant_id` where `order_details`.`user_id` = ? order by `order_details`.`id` desc limit ? offset ?',
    [userId, perPage, offset],
  );
  const total = await count('select * from `orders` inner join `order_details` on `order_details`.`order_id` = `orders`.`id` where `orders`.`user_id` = ?', [userId]);
  return {
    data: rows.map((r) => ({ ...r, quantity: num(r.quantity), unit_price: num(r.unit_price), grand_total: num(r.grand_total), status_label: ORDER_STATUS[r.order_status] ?? 'Pending', cancellable: [0, 1, 2].includes(Number(r.order_status)) })),
    current_page: Number(page),
    per_page: perPage,
    total,
    last_page: Math.max(1, Math.ceil(total / perPage)),
  };
}

/** UserController@vieworder */
export async function orderDetail(userId, detailId) {
  const d = await first(
    'select `order_details`.*, `orders`.`order_number`, `orders`.`billing_address`, `orders`.`shipping_address`, `orders`.`payment_type`, `orders`.`payment_status`, `orders`.`grand_total`, `orders`.`partial_amount`, `orders`.`remaining_amount`, `orders`.`created_at` as `ordered_at`, `orders`.`track_link`, `orders`.`order_status_msg` from `order_details` inner join `orders` on `orders`.`id` = `order_details`.`order_id` where `order_details`.`id` = ? and `order_details`.`user_id` = ?',
    [detailId, userId],
  );
  if (!d) throw new AppError('Order not found', 404);
  const others = await select('select `id`, `product_name`, `variant_name`, `quantity`, `unit_price`, `order_status`, `product_img` from `order_details` where `order_id` = ? and `id` <> ? order by `id` desc', [d.order_id, d.id]);
  const variant = await first('select `pdf` from `product_variants` where `id` = ?', [d.variant_id]);
  return {
    ...d,
    billing_address: JSON.parse(d.billing_address || 'null'),
    shipping_address: JSON.parse(d.shipping_address || 'null'),
    status_label: ORDER_STATUS[d.order_status] ?? 'Pending',
    cancellable: [0, 1, 2].includes(Number(d.order_status)),
    pdf: variant?.pdf ?? null,
    other_items: others,
  };
}

/**
 * The ordered product's PDF (formula book / brochure) as a download, for the customer's own order only
 * (old site: /download-pdf). Returns { path, name } of the file in the old public/product/pdf folder.
 */
export async function orderPdf(userId, detailId) {
  const row = await first(
    'select `product_variants`.`pdf`, `order_details`.`product_name` from `order_details` inner join `product_variants` on `product_variants`.`id` = `order_details`.`variant_id` where `order_details`.`id` = ? and `order_details`.`user_id` = ?',
    [detailId, userId],
  );
  const file = row?.pdf ? path.basename(String(row.pdf)) : null;
  if (!file || !config.legacy.publicPath) throw new AppError('No PDF for this order', 404);
  const full = path.join(config.legacy.publicPath, 'product', 'pdf', file);
  try {
    await fs.access(full);
  } catch {
    throw new AppError('No PDF for this order', 404);
  }
  const name = `${String(row.product_name || 'right-human').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').slice(0, 60) || 'right-human'}.pdf`;
  return { path: full, name };
}

/** UserController@cancelorder: statuses 0/1/2 → 4 */
export async function cancelOrder(userId, detailId) {
  const d = await first('select * from `order_details` where `id` = ? and `user_id` = ?', [detailId, userId]);
  if (!d) throw new AppError('Order not found', 404);
  if (![0, 1, 2].includes(Number(d.order_status))) throw new AppError('This order can no longer be cancelled', 409);
  await update('order_details', { order_status: 4, updated_at: now() }, '`id` = ?', [d.id]);
  return { cancelled: true };
}

/** UserController@index (dashboard numbers) */
export async function dashboard(userId) {
  const user = await first('select `id`, `name`, `email`, `phone`, `wallet_amt`, `referalmlmuniqueid`, `activate`, `created_at` from `users` where `id` = ?', [userId]);
  const [spent, orderCount, referrals, activeReferrals, pairs, withdrawals, coupons, wishCount] = await Promise.all([
    sum('select sum(`grand_total`) as aggregate from `orders` where `user_id` = ?', [userId]),
    count('select * from `orders` inner join `order_details` on `order_details`.`order_id` = `orders`.`id` where `orders`.`user_id` = ?', [userId]),
    select('select `id`, `name`, `phone`, `referalmlmuniqueid`, `activate`, `position`, `created_at` from `users` where `referral_user_id` = ? order by `id` desc', [userId]),
    count('select * from `users` where `referral_user_id` = ? and `activate` = 1', [userId]),
    select('select COUNT(mlmpairuniqueid) as count from `users` where `referral_user_id` = ? group by `mlmpairuniqueid`', [userId]),
    select('select * from `withdrawalrequest` where `user_id` = ? order by `id` desc', [userId]),
    select('select `user_coupans`.`id`, `user_coupans`.`end_date`, `user_coupans`.`scratch_coupan`, `user_coupans`.`get_coupan`, `user_coupans`.`status`, `coupans`.`coupan_code`, `coupans`.`coupan_type`, `coupans`.`coupan_value`, `coupans`.`minimum_order_amt_redeem` from `user_coupans` inner join `coupans` on `coupans`.`id` = `user_coupans`.`coupan_id` where `user_coupans`.`user_id` = ? order by `user_coupans`.`id` desc', [userId]),
    count('select * from `add_to_wishlists` where `user_id` = ?', [userId]),
  ]);
  const pairCount = pairs.filter((p) => Number(p.count) === 2).length;
  return {
    user: { ...user, wallet_amt: num(user.wallet_amt) },
    stats: { total_spent: num(spent), orders: orderCount, wishlist: wishCount, referrals: referrals.length, active_referrals: activeReferrals, pairs: pairCount },
    referrals,
    withdrawals,
    coupons,
  };
}

/** walletrequestsend (same row the mobile app creates) */
export async function requestWithdrawal(userId, { bankaccountnumber, ifsc, name, amount }) {
  const user = await first('select `wallet_amt` from `users` where `id` = ?', [userId]);
  if (num(amount) <= 0) throw new AppError('Enter a valid amount', 422);
  if (num(amount) > num(user.wallet_amt)) throw new AppError('Amount is more than your wallet balance', 422);
  await insert('withdrawalrequest', { user_id: userId, bankaccountnumber, ifsc, name, amount: String(amount), datetime: now() });
  return { requested: true };
}

/** /user/scratch coupon (CoupanController@scratchcoupan) */
export async function scratchCoupon(userId, userCouponId) {
  await update('user_coupans', { scratch_coupan: 1 }, '`id` = ? and `user_id` = ?', [userCouponId, userId]);
  return { scratched: true };
}

export async function updateProfile(userId, { name, email }) {
  if (email && (await exists('select * from `users` where `email` = ? and `id` <> ?', [email, userId]))) {
    throw new AppError('This email is already used by another account', 422);
  }
  await update('users', { name, email: email ?? '', updated_at: now() }, '`id` = ?', [userId]);
  return first('select `id`, `name`, `email`, `phone` from `users` where `id` = ?', [userId]);
}

/** Account deletion (replaces the unauthenticated /userdeleteupdate): soft delete own account */
export async function deleteAccount(userId) {
  await update('users', { deleted_at: now(), device_token: null }, '`id` = ?', [userId]);
  return { deleted: true };
}

function saveUpload(file, folder) {
  if (!file) return null;
  if (!config.legacy.publicPath) throw new AppError('Uploads are not configured (LEGACY_PUBLIC_PATH)', 503);
  const ext = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'application/pdf': '.pdf' }[file.mimetype] ?? '';
  const name = `${Date.now()}${crypto.randomInt(100, 999)}${ext}`;
  const dir = path.join(config.legacy.publicPath, folder);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, name), file.buffer);
  return name;
}

/** FrontendController@memberstore (add an MLM member under the logged-in user) */
export async function createMember(userId, input, files) {
  const image = files.find((f) => f.fieldname === 'image');
  if (!image) throw new AppError('Photo is required', 422);
  if (!input.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) throw new AppError('A valid email is required', 422);
  if (await exists('select * from `users` where `phone` = ?', [input.mobile])) throw new AppError('Mobile number is already exists', 409);
  if (await exists('select * from `users` where `email` = ?', [input.email])) throw new AppError('The email has already been taken.', 409);

  const info = await first('select * from `info_numbers`');
  const latest = await first("select `referalmlmuniqueid` from `users` where `referalmlmuniqueid` != '' order by `id` desc");
  const lastNo = latest ? String(latest.referalmlmuniqueid).slice(String(latest.referalmlmuniqueid).indexOf('-') + 1) : '0';
  const referralNo = `${info?.prefix_for_referral ?? 'RH'}-${padLeft(Number.parseInt(lastNo, 10) + 1 || 1, Number(info?.length_for_referral_no ?? 4))}`;
  const lastChild = await first('select * from `users` where `referral_user_id` = ? order by `id` desc', [userId]);

  const base = {
    name: input.name,
    email: input.email,
    type: 0,
    phone: input.mobile,
    password: await hashPassword(input.password || crypto.randomBytes(9).toString('base64url')),
    address: input.address ?? null,
    age: input.age ?? null,
    referral_user_id: userId,
    user_img: saveUpload(image, 'images'),
    documentimage: saveUpload(files.find((f) => f.fieldname === 'documentimage'), 'document'),
    referalmlmuniqueid: referralNo,
  };
  // pair the 2nd child with the previous one (position 1), otherwise start a new pair id
  const pair = lastChild && Number(lastChild.position) === 0
    ? { position: 1, mlmpairuniqueid: lastChild.mlmpairuniqueid }
    : { mlmpairuniqueid: `mlm${rand(10000, 99999)}` };
  await insert('users', { ...base, ...pair });
  return { created: true, referral_id: referralNo };
}
