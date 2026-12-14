/**
 * Website checkout. Ports FrontendController checkout pages + OrderController::orderSubmit
 * (cart) and ::directorderSubmit (buy now) + CoupanController::userCoupan (reward coupon).
 *
 * Payment options (same as the old site):
 *   cod     → Cash On Delivery, nothing paid now
 *   partial → pay only the product advance online (Razorpay), rest on delivery
 *   (cod and partial are off unless CHECKOUT_COD_ENABLED=true; owner, 14 Dec 2026)
 *   full    → pay everything online (Razorpay)
 *   wallet  → pay from users.wallet_amt (cart only)
 */
import { config } from '../../config/env.js';
import { AppError } from '../../utils/AppError.js';
import { count, exists, first, insert, remove, select, sum, update } from '../../utils/legacy/db.js';
import { jsonEncode, md5Uniqid, now, num } from '../../utils/legacy/php.js';
import { coupanCheck } from '../legacy/coupon.service.js';
import { invoiceNumber, nextOrderNumber } from '../legacy/order.service.js';
import { websiteContent } from '../legacy/common.js';
import { orderAddressJson } from './address.service.js';
import { getCart } from './cart.service.js';
import * as razorpay from './razorpay.service.js';

const PAYMENTS = ['cod', 'partial', 'full', 'wallet'];

async function directItem(variantId) {
  const row = await first(
    "select `products`.`id` as `product_id`, `products`.`name` as `product_name`, `products`.`shipping_amt`, `products`.`advance_amount`, `products`.`vendor_id`, `products`.`added_by`, `products`.`shipping_type`, `product_variants`.`id` as `variant_id`, `product_variants`.`variant_name`, `product_variants`.`stock`, `product_variants`.`product_img`, `product_variants`.`mrp`, `product_variants`.`unit_price` from `products` inner join `product_variants` on `product_variants`.`product_id` = `products`.`id` where `product_variants`.`id` = ? and `product_variants`.`variant_status` = 1 and `products`.`deleted_at` is null",
    [variantId],
  );
  if (!row) throw new AppError('Product not available', 404);
  if (num(row.stock) < 1) throw new AppError('Product is out of stock', 409);
  return row;
}

/** Totals shown on the checkout page and charged by placeOrder() */
export async function quote(userId, { mode = 'cart', variantId, coupon } = {}) {
  let items;
  let subtotal;
  let shipping;
  let advance;
  if (mode === 'direct') {
    const d = await directItem(variantId);
    items = [{ product_id: d.product_id, variant_id: d.variant_id, name: d.product_name, variant_name: d.variant_name, image: d.product_img, quantity: 1, price: num(d.unit_price), mrp: num(d.mrp), total: num(d.unit_price) }];
    subtotal = num(d.unit_price);
    shipping = num(d.shipping_amt);
    advance = num(d.advance_amount ?? 0);
  } else {
    const cart = await getCart(userId);
    if (!cart.items.length) throw new AppError('Your cart is empty', 409);
    ({ items, subtotal, shipping, advance } = cart);
  }
  const grandTotal = subtotal + shipping;

  let couponResult = null;
  if (coupon) {
    const check = await coupanCheck(coupon, subtotal, userId);
    couponResult = check.status === 1
      ? { valid: true, code: check.coupandata.coupan_code, discount: num(check.coupandata.coupan_discount), grand_total: num(check.coupandata.grand_total), label: check.coupandata.coupan_value }
      : { valid: false, message: check.msg };
  }

  const user = await first('select `wallet_amt` from `users` where `id` = ?', [userId]);
  const payable = couponResult?.valid ? couponResult.grand_total : grandTotal;
  return {
    mode,
    items,
    subtotal,
    shipping,
    grand_total: grandTotal,
    advance,
    coupon: couponResult,
    payable,
    wallet_balance: num(user?.wallet_amt ?? 0),
    options: {
      cod: config.checkout.codEnabled,
      partial: config.checkout.codEnabled && advance > 0 && !couponResult?.valid,
      full: true,
      wallet: mode === 'cart' && num(user?.wallet_amt ?? 0) >= payable,
    },
  };
}

/** Amount charged online for a payment option */
function amountFor(q, payment) {
  if (payment === 'partial') return q.advance;
  if (payment === 'full') return q.payable;
  return 0;
}

/**
 * Step 1. cod / wallet → order created now.
 * partial / full → Razorpay order created; the browser pays, then confirmPayment().
 */
export async function placeOrder(userId, { mode = 'cart', variantId, addressId, payment, coupon, staffId }) {
  if (!PAYMENTS.includes(payment)) throw new AppError('Choose a payment method', 422);
  if ((payment === 'cod' || payment === 'partial') && !config.checkout.codEnabled) {
    throw new AppError('Cash on delivery is not available. Please pay online.', 422);
  }
  if (mode === 'direct' && payment === 'wallet') throw new AppError('Wallet is available for cart checkout only', 422);
  if (payment === 'partial' && coupon) throw new AppError('Coupons apply to full payment only', 422);
  await orderAddressJson(userId, addressId); // validates the address belongs to the user
  const q = await quote(userId, { mode, variantId, coupon });
  if (coupon && !q.coupon?.valid) throw new AppError(q.coupon?.message || 'Invalid coupon', 422);

  if (payment === 'cod' || payment === 'wallet') {
    if (payment === 'wallet' && q.wallet_balance < q.payable) throw new AppError('Your wallet amount is low', 409);
    const ctx = { mode, variantId, addressId, coupon, staffId };
    const orderId = payment === 'cod'
      ? await createOrder(userId, ctx, { paymentDetail: null, paymentType: 'Cash On Delivery', paymentStatus: '0', paid: 0 })
      : await createOrder(userId, ctx, { paymentDetail: null, paymentType: 'Wallet', paymentStatus: '1', paid: 0, walletDebit: q.payable });
    return { order_id: orderId };
  }

  const amount = amountFor(q, payment);
  if (!(amount > 0)) throw new AppError('Nothing to pay online for this option', 422);
  const rp = await razorpay.createOrder(amount, `rh_${userId}_${Date.now()}`, {
    user_id: String(userId),
    mode,
    variant_id: String(variantId ?? ''),
    address_id: String(addressId),
    payment,
    coupon: coupon ?? '',
    staff_id: staffId ? String(staffId) : '',
  });
  return { razorpay: { key: await razorpay.publicKey(), order_id: rp.id, amount: rp.amount, currency: rp.currency } };
}

/** Step 2 (online): verify the Razorpay signature + order, then create the order once. */
export async function confirmPayment(userId, { razorpay_order_id: rpOrderId, razorpay_payment_id: paymentId, razorpay_signature: signature }) {
  if (!(await razorpay.verifySignature(rpOrderId, paymentId, signature))) throw new AppError('Payment verification failed', 400);
  const existing = await first('select `id` from `orders` where `razorpay_order_id` = ? and `user_id` = ?', [rpOrderId, userId]);
  if (existing) return { order_id: existing.id };

  const rp = await razorpay.fetchOrder(rpOrderId);
  if (String(rp.notes?.user_id) !== String(userId)) throw new AppError('Payment does not belong to this account', 403);
  if (!(num(rp.amount_paid) > 0)) throw new AppError('Payment not completed', 409);

  const n = rp.notes;
  const orderId = await createOrder(
    userId,
    { mode: n.mode, variantId: n.variant_id || null, addressId: n.address_id, coupon: n.coupon || null, staffId: n.staff_id || null },
    { paymentDetail: 'RazorPay', paymentType: 'Online Payment', paymentStatus: '1', paid: num(rp.amount_paid) / 100, razorpayOrderId: rpOrderId },
  );
  return { order_id: orderId };
}

async function createOrder(userId, ctx, pay) {
  const address = await orderAddressJson(userId, ctx.addressId);
  const orderId = ctx.mode === 'direct'
    ? await directOrderSubmit(userId, ctx, pay, address)
    : await orderSubmit(userId, ctx, pay, address);
  await rewardCoupon(userId, orderId);
  return orderId;
}

/** OrderController::orderSubmit (cart) */
async function orderSubmit(userId, ctx, pay, { billing, shipping }) {
  const wc = await websiteContent();
  const cartRows = await select(
    'select `add_to_carts`.*, `products`.`shipping_amt`, `products`.`name` as `product_name`, `product_variants`.`variant_name`, `product_variants`.`product_img`, `product_variants`.`mrp` from `add_to_carts` inner join `products` on `products`.`id` = `add_to_carts`.`product_id` inner join `product_variants` on `product_variants`.`id` = `add_to_carts`.`variant_id` where `add_to_carts`.`user_id` = ?',
    [userId],
  );
  if (!cartRows.length) throw new AppError('Your cart is empty', 409);
  const cartTotal = num(await sum('select sum(`total_price`) as aggregate from `add_to_carts` where `user_id` = ?', [userId]));

  let grandTotal = cartTotal;
  let couponCode = null;
  let couponDiscount = null;
  if (ctx.coupon) {
    const check = await coupanCheck(ctx.coupon, cartTotal, userId);
    if (check.status === 1) {
      couponCode = check.coupandata.coupan_code;
      couponDiscount = check.coupandata.coupan_discount;
      grandTotal = num(check.coupandata.grand_total);
    }
  }
  const ts = now();
  const orderId = await insert('orders', {
    temp_invoice: `${wc.site_name}${md5Uniqid(userId)}`,
    order_number: await nextOrderNumber(),
    user_id: userId,
    billing_address: jsonEncode(billing),
    shipping_address: jsonEncode(shipping),
    payment_type: pay.paymentType,
    payment_status: pay.paymentStatus,
    u_order_status: '0',
    payment_details: pay.paymentDetail,
    currency: '₹',
    grand_total: grandTotal,
    remaining_amount: grandTotal - pay.paid,
    partial_amount: pay.paid,
    coupon_discount: couponDiscount,
    code: couponCode,
    created_at: ts,
    updated_at: ts,
    razorpay_order_id: pay.razorpayOrderId ?? null,
    websitestatus: 1,
  });

  if (pay.walletDebit) {
    const u = await first('select `wallet_amt` from `users` where `id` = ?', [userId]);
    await update('users', { wallet_amt: num(u.wallet_amt) - pay.walletDebit }, '`id` = ?', [userId]);
  }
  await markActive(userId, grandTotal);

  for (const cart of cartRows) {
    await remove('visited_users', '`user_id` = ? and `product_id` = ?', [userId, cart.product_id]);
    const invoiceNo = await invoiceNumber();
    const prod = await first('select * from `products` where `id` = ? and `deleted_at` is null', [cart.product_id]);
    const pv = await first('select * from `product_variants` where `id` = ? and `deleted_at` is null', [cart.variant_id]);
    if (!prod || !pv) throw new AppError('A product in your cart is no longer available', 409);
    const qty = num(cart.quantity);
    await insert('order_details', {
      order_id: orderId,
      invoice_number: invoiceNo,
      vendor_id: prod.vendor_id,
      vendor_type: prod.added_by,
      product_id: cart.product_id,
      variant_id: cart.variant_id,
      product_name: cart.product_name,
      variant_name: cart.variant_name,
      unit_price: cart.unit_price,
      mrp: pv.mrp,
      payment_status: pay.paymentStatus,
      order_status: '0',
      delivery_status: '0',
      quantity: qty,
      shipping_type: prod.shipping_type,
      shipping_cost: prod.shipping_amt,
      // the old code always took this branch (`if ($prod_variant)`)
      tax_type: 'SGST/CGST',
      tax: pv.sgst_cent,
      tax_amount: num(pv.sgst) * 2 * qty,
      user_id: userId,
      product_img: cart.product_img,
      created_at: ts,
      updated_at: ts,
    });
    await decrementStock(pv, prod, qty, ts);
    await remove('add_to_carts', "`user_id` = ? and `variant_id` = ? and `status` = '1'", [userId, cart.variant_id]);
    if (num(pv.stock) - qty === 0 && (await count("select * from `add_to_carts` where `variant_id` = ? and `status` = '1'", [cart.variant_id])) >= 1) {
      await update('add_to_carts', { status: '1' }, '`user_id` = ? and `variant_id` = ?', [userId, cart.variant_id]);
    }
  }

  if (!couponCode) {
    const shippingSum = num(await sum('select sum(`shipping_cost`) as aggregate from `order_details` where `order_id` = ?', [orderId]));
    await update('orders', { grand_total: grandTotal + shippingSum, remaining_amount: grandTotal + shippingSum - pay.paid, updated_at: now() }, '`id` = ?', [orderId]);
  } else {
    // CoupanController::successCoupan
    const c = await first('select `id` from `coupans` where `coupan_code` = ?', [couponCode]);
    if (c) await update('user_coupans', { scratch_coupan: 1, get_coupan: 1, status: 0 }, '`coupan_id` = ? and `user_id` = ?', [c.id, userId]);
  }
  return orderId;
}

/** OrderController::directorderSubmit (buy now) */
async function directOrderSubmit(userId, ctx, pay, { billing, shipping }) {
  const wc = await websiteContent();
  const d = await directItem(ctx.variantId);
  const total = num(d.unit_price) + num(d.shipping_amt);
  let couponCode = null;
  let couponDiscount = null;
  if (ctx.coupon) {
    const check = await coupanCheck(ctx.coupon, num(d.unit_price), userId);
    if (check.status === 1) {
      couponCode = check.coupandata.coupan_code;
      couponDiscount = check.coupandata.coupan_discount;
    }
  }
  const staffId = ctx.staffId && /^\d+$/.test(String(ctx.staffId)) ? String(ctx.staffId) : null;
  const ts = now();
  const orderId = await insert('orders', {
    temp_invoice: `${wc.site_name}${md5Uniqid(userId)}`,
    order_number: await nextOrderNumber(),
    user_id: userId,
    billing_address: jsonEncode(billing),
    shipping_address: jsonEncode(shipping),
    payment_type: pay.paymentType,
    payment_status: pay.paymentStatus,
    u_order_status: '0',
    payment_details: pay.paymentDetail,
    currency: '₹',
    grand_total: total,
    remaining_amount: num(d.unit_price) - pay.paid,
    partial_amount: pay.paid,
    coupon_discount: couponDiscount,
    code: couponCode,
    created_at: ts,
    updated_at: ts,
    websitestatus: 1,
    staff_id: staffId,
    online_offline: staffId ? 'online' : null,
    razorpay_order_id: pay.razorpayOrderId ?? null,
  });
  await insert('order_details', {
    order_id: orderId,
    invoice_number: await invoiceNumber(),
    vendor_id: d.vendor_id,
    vendor_type: d.added_by,
    product_id: d.product_id,
    variant_id: d.variant_id,
    product_name: d.product_name,
    variant_name: d.variant_name,
    unit_price: d.unit_price,
    mrp: d.mrp,
    payment_status: pay.paymentStatus,
    order_status: '0',
    delivery_status: '0',
    quantity: 1,
    shipping_type: d.shipping_type,
    shipping_cost: d.shipping_amt,
    user_id: userId,
    product_img: d.product_img,
  });
  const pv = await first('select * from `product_variants` where `id` = ?', [d.variant_id]);
  const prod = await first('select * from `products` where `id` = ?', [d.product_id]);
  await decrementStock(pv, prod, 1, ts);
  await remove('visited_users', '`user_id` = ? and `product_id` = ?', [userId, d.product_id]);
  return orderId;
}

async function decrementStock(pv, prod, qty, ts) {
  const stock = num(pv.stock) - qty;
  await update('product_variants', { stock, ...(stock === 0 ? { variant_status: '0' } : {}), updated_at: ts }, '`id` = ?', [pv.id]);
  const total = num(prod.total_stock) - qty;
  await update('products', { total_stock: total, ...(total === 0 ? { product_status: '0' } : {}), updated_at: ts }, '`id` = ?', [prod.id]);
}

/**
 * From OrderController::orderSubmit: a buyer whose lifetime orders (or this order) reach ₹10,000
 * becomes an active member (users.activate = 1, shown as "Active members" in the team view).
 * The old referral wallet payout is intentionally NOT ported (business decision, 1 Dec 2026).
 */
async function markActive(userId, grandTotal) {
  const lifetime = num(await sum('select sum(`grand_total`) as aggregate from `orders` where `user_id` = ?', [userId]));
  if (lifetime >= 10000 || grandTotal >= 10000) await update('users', { activate: 1 }, '`id` = ?', [userId]);
}

/** CoupanController::userCoupan / adduserCoupan — reward coupon after an order */
async function rewardCoupon(userId, orderId) {
  const price = num(await sum('select sum(`unit_price`) as aggregate from `order_details` where `order_id` = ?', [orderId]));
  if (await exists("select * from `coupans` where `minimum_amt` <= ? and `coupan_for` = '1' and `coupan_status` = '1' and `deleted_at` is null", [price])) {
    return addUserCoupon(userId, orderId, 1, price);
  }
  if (await exists("select * from `coupans` where `coupan_for` = '2' and `coupan_status` = '1' and `deleted_at` is null")) {
    const details = await select('select `unit_price` from `order_details` where `order_id` = ?', [orderId]);
    for (const d of details) {
      if (await exists("select * from `coupans` where `minimum_amt` <= ? and `coupan_for` = '2' and `coupan_status` = '1' and `deleted_at` is null", [d.unit_price])) {
        return addUserCoupon(userId, orderId, 2, d.unit_price);
      }
    }
  }
  return 0;
}

async function addUserCoupon(userId, orderId, coupanFor, price) {
  const owned = (await select('select `coupan_id` from `user_coupans` where `user_id` = ?', [userId])).map((r) => r.coupan_id);
  const notIn = owned.length ? ` and \`id\` not in (${owned.map(() => '?').join(',')})` : '';
  const coupon = await first(
    `select * from \`coupans\` where \`minimum_amt\` <= ? and \`coupan_for\` = ? and \`coupan_status\` = '1' and \`deleted_at\` is null${notIn}`,
    [price, coupanFor, ...owned],
  );
  if (!coupon) return 0;
  const start = now();
  const end = new Date(`${start.replace(' ', 'T')}Z`);
  end.setUTCDate(end.getUTCDate() + num(coupon.coupan_validity));
  await insert('user_coupans', {
    user_id: userId,
    coupan_id: coupon.id,
    order_id: orderId,
    start_date: start,
    end_date: end.toISOString().slice(0, 19).replace('T', ' '),
    status: 1,
  });
  return 1;
}

/** Order success page (FrontendController@productordersuccess) */
export async function orderSummary(userId, orderId) {
  const order = await first('select * from `orders` where `id` = ? and `user_id` = ?', [orderId, userId]);
  if (!order) throw new AppError('Order not found', 404);
  const details = await select('select `id`, `product_name`, `variant_name`, `variant_id`, `quantity`, `unit_price`, `mrp`, `shipping_cost`, `product_img`, `order_status`, `invoice_number` from `order_details` where `order_id` = ?', [orderId]);
  const reward = await first(
    'select `coupans`.`coupan_code`, `coupans`.`coupan_type`, `coupans`.`coupan_value`, `coupans`.`minimum_order_amt_redeem`, `user_coupans`.`end_date`, `user_coupans`.`scratch_coupan` from `user_coupans` inner join `coupans` on `coupans`.`id` = `user_coupans`.`coupan_id` where `user_coupans`.`user_id` = ? and `user_coupans`.`order_id` = ?',
    [userId, orderId],
  );
  return {
    id: order.id,
    order_number: order.order_number,
    payment_type: order.payment_type,
    payment_status: order.payment_status,
    grand_total: num(order.grand_total),
    paid: num(order.partial_amount ?? 0),
    remaining: num(order.remaining_amount ?? 0),
    created_at: order.created_at,
    shipping_address: JSON.parse(order.shipping_address || 'null'),
    items: details.map((d) => ({ ...d, quantity: num(d.quantity), unit_price: num(d.unit_price), mrp: num(d.mrp), shipping_cost: num(d.shipping_cost) })),
    reward_coupon: reward,
  };
}
