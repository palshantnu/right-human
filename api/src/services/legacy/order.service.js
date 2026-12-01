/**
 * Order creation from AppController (buynowapp / buynowonline) and
 * OrderController::orderSubmitapp (cart checkout).
 *
 * NOTE: the live orderSubmitapp (OrderController.php line 1110) references $orders and
 * $order_details that are never defined, so cart checkout fails there. This ports the
 * last working version (commented out at line 954), see docs/LEGACY-API.md.
 */
import { count, exists, first, insert, remove, select, sum, update } from '../../utils/legacy/db.js';
import { isNumeric, jsonEncode, looseEq, md5Uniqid, now, num, padLeft, PhpError } from '../../utils/legacy/php.js';
import { findOrFail, websiteContent } from './common.js';

/** str_pad($order->order_number + 1, 4, '0', STR_PAD_LEFT) using `order by order_number desc` (string sort) */
export async function nextOrderNumber() {
  const order = await first('select `order_number` from `orders` order by `order_number` desc');
  if (!order) return '0001';
  return padLeft(num(order.order_number) + 1, 4);
}

const INT64_MAX = 9223372036854775807n;
const TWO_64 = 18446744073709551616n;

/**
 * sprintf('%04d', $numericString + 1) on 64-bit PHP 8:
 * integer strings that fit in int64 stay exact; anything larger becomes a float, and
 * converting that float back to int wraps modulo 2^64 (zend_dval_to_lval).
 */
function phpSprintfD4(numeric) {
  let value;
  if (/^\d+$/.test(numeric) && BigInt(numeric) + 1n <= INT64_MAX) {
    value = BigInt(numeric) + 1n;
  } else {
    const f = Math.trunc(Number(numeric) + 1);
    if (!Number.isFinite(f)) return '0000';
    let wrapped = ((BigInt(f) % TWO_64) + TWO_64) % TWO_64;
    if (wrapped > INT64_MAX) wrapped -= TWO_64;
    value = wrapped;
  }
  const negative = value < 0n;
  const body = (negative ? -value : value).toString().padStart(negative ? 3 : 4, '0');
  return negative ? `-${body}` : body;
}

/** invoiceNumber(): site_name + sprintf('%04d', digits_of(latest temp_invoice) + 1) */
export async function invoiceNumber() {
  const latest = await first('select * from `orders` order by `created_at` desc');
  const wc = await websiteContent();
  if (!latest) return `${wc.site_name}0001`;
  const digits = String(latest.temp_invoice ?? '').replace(/[^0-9.]/g, '');
  if (!isNumeric(digits)) throw new PhpError('A non-numeric value encountered');
  return `${wc.site_name}${phpSprintfD4(digits)}`;
}

const asArray = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);

async function taxFor(state, prod, variant, quantity) {
  const sameState = state
    ? await exists('select * from `delivery_addresses` where `state_id` = ? and `vendor_id` = ?', [state.id, prod.vendor_id])
    : false;
  if (sameState) return { tax_type: 'SGST/CGST', tax: variant.sgst_cent, tax_amount: num(variant.sgst) * 2 * quantity };
  return { tax_type: 'IGST', tax: variant.igst_cent, tax_amount: num(variant.igst) * quantity };
}

const findState = (name) =>
  first('select * from `states` where `state_name` = ? and `states`.`deleted_at` is null', [name]);

/** buynowapp (COD, with advance) / buynowonline */
export async function buyNow(input, { cod }) {
  const wc = await websiteContent();
  const userId = input.user_id;
  const shipping = input.shipping_address;
  const billing = input.billing_address;
  const productId = input.product_id;
  const variantId = input.variant_id;
  const advance = input.advance_amount;

  const pv = await first("select * from `product_variants` where `id` = ? and `variant_status` = 1", [variantId]);
  if (!pv) throw new PhpError('Attempt to read property "unit_price" on null');
  const remaining = cod ? num(pv.unit_price) - num(advance) : undefined;
  const ts = now();

  const order = {
    temp_invoice: `${wc.site_name}${md5Uniqid(userId)}`,
    order_number: await nextOrderNumber(),
    user_id: userId,
    billing_address: jsonEncode(shipping),
    shipping_address: jsonEncode(billing),
    payment_type: cod ? 'Cash On Delivery' : 'Online Payment',
    payment_status: '0',
    u_order_status: '0',
    payment_details: null,
    ...(cod
      ? { currency: '₹', grand_total: pv.unit_price, remaining_amount: remaining, partial_amount: advance, razorpay_order_id: input.razorpay_order_id, staff_id: input.staff_id, online_offline: 'online' }
      : { staff_id: input.staff_id, online_offline: 'online', currency: '₹', grand_total: pv.unit_price, razorpay_order_id: input.razorpay_order_id }),
    created_at: ts,
    updated_at: ts,
  };
  const orderId = await insert('orders', order);

  const state = await findState(asArray(billing)?.user_state ?? null);
  const invoiceNo = await invoiceNumber();
  const prod = await first('select * from `products` where `id` = ?', [productId]);
  const variant = await first('select * from `product_variants` where `id` = ?', [variantId]);
  if (!prod || !variant) throw new PhpError('Attempt to read property on null');
  const tax = await taxFor(state, prod, variant, 1);

  await insert('order_details', {
    order_id: orderId,
    invoice_number: invoiceNo,
    vendor_id: prod.vendor_id,
    vendor_type: prod.added_by,
    product_id: productId,
    variant_id: variantId,
    product_name: prod.name,
    variant_name: variant.variant_name,
    unit_price: variant.unit_price,
    mrp: variant.mrp,
    payment_status: '0',
    order_status: '0',
    delivery_status: '0',
    quantity: 1,
    shipping_type: prod.shipping_type,
    shipping_cost: prod.shipping_amt,
    ...tax,
    user_id: userId,
    product_img: variant.product_img,
    ...(cod ? { remaining_amount: remaining, partial_amount: advance } : {}),
    created_at: ts,
    updated_at: ts,
  });

  const v2 = await first('select * from `product_variants` where `id` = ?', [variantId]);
  if (v2) {
    const newStock = num(v2.stock) - 1;
    await update('product_variants', { stock: newStock, variant_status: newStock === 0 ? '0' : v2.variant_status }, '`id` = ?', [variantId]);
  }
  const p2 = await first('select * from `products` where `id` = ?', [productId]);
  if (p2) {
    const newTotal = num(p2.total_stock) - 1;
    await update('products', { total_stock: newTotal, product_status: newTotal === 0 ? '0' : p2.product_status }, '`id` = ?', [productId]);
  }
  await remove('visited_users', '`user_id` = ? and `product_id` = ?', [userId, productId]);
  return { status: true, massege: 'order successfull', order_id: orderId };
}

/**
 * orderSubmitapp($payment_detail, $payment_type, $payment_status, $userid,
 *                $billing_address, $shipping_address, $advance_amount, $razorpay_order_id, $staff_id)
 * Callers pass the request's shipping_address as $billing_address and vice versa; kept as-is.
 */
export async function orderSubmitApp({ paymentDetail, paymentType, paymentStatus, userId, billingAddress, shippingAddress, advanceAmount = '', razorpayOrderId = null, staffId = '' }) {
  if (!asArray(billingAddress)) throw new PhpError('Trying to access array offset on value of type null');
  const wc = await websiteContent();
  const cartRows = await select(
    'select `add_to_carts`.*, `products`.`name` as `product_name`, `products`.`currency`, `product_variants`.`variant_name`, `product_variants`.`variant_name`, `product_variants`.`stock` as `variant_stock`, `product_variants`.`product_img`, `product_variants`.`mrp` from `add_to_carts` inner join `products` on `products`.`id` = `add_to_carts`.`product_id` inner join `product_variants` on `product_variants`.`id` = `add_to_carts`.`variant_id` where `add_to_carts`.`user_id` = ?',
    [userId],
  );
  const cartTotal = await sum('select sum(`total_price`) as aggregate from `add_to_carts` where `user_id` = ?', [userId]);
  const grandTotal = cartTotal;
  const remaining = num(grandTotal) - num(advanceAmount);

  if (paymentType === 'wallet') {
    const user = await first('select * from `users` where `id` = ?', [userId]);
    await update('users', { wallet_amt: num(user?.wallet_amt) - num(cartTotal) }, '`id` = ?', [userId]);
  }

  // Order::insertGetId bypasses Eloquent timestamps, so created_at stays NULL (as on the old server).
  const orderId = await insert('orders', {
    temp_invoice: `${wc.site_name}${md5Uniqid(userId)}`,
    order_number: await nextOrderNumber(),
    user_id: userId,
    billing_address: jsonEncode(billingAddress),
    shipping_address: jsonEncode(shippingAddress),
    payment_type: paymentType,
    payment_status: paymentStatus,
    u_order_status: '0',
    payment_details: paymentDetail,
    currency: '₹',
    grand_total: grandTotal,
    coupon_discount: null,
    code: null,
    remaining_amount: remaining,
    partial_amount: advanceAmount ?? null,
    razorpay_order_id: razorpayOrderId,
    staff_id: staffId,
  });

  // Missing state no longer aborts the order (IGST default), same as the patched buy-now flow.
  const state = await findState(billingAddress.user_state ?? null);

  for (const cart of cartRows) {
    await remove('visited_users', '`user_id` = ? and `product_id` = ?', [userId, cart.product_id]);
    const invoiceNo = await invoiceNumber();
    const prod = await findOrFail('products', 'Product', cart.product_id, { softDeletes: true });
    const variant = await findOrFail('product_variants', 'ProductVariant', cart.variant_id, { softDeletes: true });
    const tax = await taxFor(state, prod, variant, num(cart.quantity));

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
      mrp: variant.mrp,
      payment_status: paymentStatus,
      order_status: '0',
      delivery_status: '0',
      quantity: cart.quantity,
      shipping_type: prod.shipping_type,
      shipping_cost: prod.shipping_amt,
      ...tax,
      user_id: userId,
      product_img: cart.product_img,
      remaining_amount: remaining,
      partial_amount: advanceAmount ?? null,
    });

    const ts = now();
    const newStock = num(variant.stock) - num(cart.quantity);
    await update(
      'product_variants',
      { stock: newStock, ...(newStock === 0 ? { variant_status: '0' } : {}), updated_at: ts },
      '`id` = ?',
      [variant.id],
    );
    const newTotal = num(prod.total_stock) - num(cart.quantity);
    await update('products', { total_stock: newTotal, ...(newTotal === 0 ? { product_status: '0' } : {}), updated_at: ts }, '`id` = ?', [prod.id]);

    await remove('add_to_carts', "`user_id` = ? and `variant_id` = ? and `status` = '1'", [userId, cart.variant_id]);
    if (newStock === 0) {
      const others = await count("select * from `add_to_carts` where `variant_id` = ? and `status` = '1'", [cart.variant_id]);
      if (others >= 1) await update('add_to_carts', { status: '1' }, '`user_id` = ? and `variant_id` = ?', [userId, cart.variant_id]);
    }
  }
  return orderId;
}

export { looseEq };
