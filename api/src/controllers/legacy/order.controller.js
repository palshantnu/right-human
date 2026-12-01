/** AppController: buy now, addresses, coupons, checkout, orders */
import { config } from '../../config/env.js';
import { input } from '../../middlewares/legacyInput.js';
import { coupanCheck } from '../../services/legacy/coupon.service.js';
import { findOrFail } from '../../services/legacy/common.js';
import { buyNow, orderSubmitApp } from '../../services/legacy/order.service.js';
import { count, first, insert, select, sum, update } from '../../utils/legacy/db.js';
import { model, models } from '../../utils/legacy/eloquent.js';
import { isNumeric, jsonDecode, looseEq, now, padLeft, PhpError, toInt } from '../../utils/legacy/php.js';

function paymentGateway(row) {
  const out = model(row);
  if (out && config.legacy.hideGatewaySecret) delete out.gateway_secret_key;
  return out;
}

/** POST /api/buy-now */
export async function buyNowSummary(req, res) {
  const vid = input(req, 'variant_id');
  const userId = input(req, 'user_id');
  const gateway = paymentGateway(await first('select * from `payment_gateways` where `gateway_status` = 1 and `activate_for_product` = 1'));
  const country = models(await select("select * from `countries` where `country_status` = '1' and `countries`.`deleted_at` is null order by `country_name` asc"), { softDeletes: true });

  if (looseEq(userId, 0)) {
    return res.json({ status: '0', message: 'please login first', address: [], product_detail: [], payment_gateway: gateway, country, available_coupans: [] });
  }

  const coupans = await select(
    "select `user_coupans`.`id` as `user_use_coupanid`, `user_coupans`.`end_date`, `coupans`.* from `user_coupans` inner join `coupans` on `coupans`.`id` = `user_coupans`.`coupan_id` where `user_coupans`.`user_id` = ? and `user_coupans`.`get_coupan` = '0' and `user_coupans`.`status` = '1' and `user_coupans`.`end_date` >= ? order by `minimum_order_amt_redeem` asc",
    [userId, now()],
  );
  let address = await first(
    'select `user_addresses`.`name`, `user_addresses`.`email`, `user_addresses`.`phone`, `user_addresses`.`address` as `house_no`, `user_addresses`.`landmark`, `user_addresses`.`area`, `user_addresses`.`city`, `user_addresses`.`state`, `countries`.`country_name`, `user_addresses`.`pincode` from `user_addresses` inner join `countries` on `countries`.`id` = `user_addresses`.`country_id` where `user_addresses`.`user_id` = ? and `user_addresses`.`default_address` = 1 and `user_addresses`.`address_type` in (2, 3)',
    [userId],
  );
  if (address === null) address = 'Add Delivery Address';

  const detail = await first(
    'select `product_variants`.`id`, `product_variants`.`product_id`, `product_variants`.`variant_name`, `product_variants`.`product_img`, `product_variants`.`stock`, `product_variants`.`unit_price` as `selling_price`, `product_variants`.`mrp`, ((product_variants.unit_price+product_variants.mrp * 100)/product_variants.mrp) as discount, `product_variants`.`descriptions`, `product_variants`.`specifications`, `products`.`shipping_amt` as `delivery_charges` from `product_variants` inner join `products` on `products`.`id` = `product_variants`.`product_id` where `product_variants`.`id` = ? and `product_variants`.`deleted_at` is null',
    [vid],
  );
  if (!detail) throw new PhpError('Attempt to read property "stock" on null');

  if (Number(detail.stock) >= 1) {
    return res.json({ status: '1', message: 'product buy now', address, product_detail: detail, payment_gateway: gateway, country, available_coupans: coupans });
  }
  return res.json({ status: '0', message: 'product Out of Stock', address: [], product_detail: [], payment_gateway: gateway, country, available_coupans: coupans });
}

/** POST /api/buynow_caseondelivery */
export async function buyNowCod(req, res) {
  return res.json(await buyNow(req.input, { cod: true }));
}

/** POST /api/buynow_online */
export async function buyNowOnline(req, res) {
  return res.json(await buyNow(req.input, { cod: false }));
}

/** POST /api/coupan-redeem */
export async function coupanRedeem(req, res) {
  return res.json(await coupanCheck(input(req, 'coupan_code'), input(req, 'total_amt'), input(req, 'user_id')));
}

/** POST /api/delivery-address */
export async function deliveryAddress(req, res) {
  const userId = input(req, 'user_id');
  const fields = {
    name: input(req, 'user_name'),
    phone: input(req, 'user_phone'),
    email: input(req, 'user_mail'),
    country_id: input(req, 'user_country'),
    pincode: input(req, 'user_pincode'),
    state: input(req, 'user_state'),
    city: input(req, 'user_city'),
    area: input(req, 'user_area'),
    landmark: input(req, 'user_landmark'),
    address: input(req, 'user_location_street'),
    address_type: 1,
    address_home_office: 'Home',
    default_address: '1',
  };
  const existing = await first('select * from `user_addresses` where `user_id` = ?', [userId]);
  if (existing === null) {
    const { name, ...rest } = fields;
    await insert('user_addresses', { name, user_id: userId, ...rest });
    return res.json({ Sucess: true, Message: 'Data Stored' });
  }
  // Eloquent builder update also touches updated_at
  await update('user_addresses', { ...fields, updated_at: now() }, '`user_id` = ?', [userId]);
  return res.json({ status: '1', message: 'address updated successfully' });
}

/** GET /api/fetchaddress/{id?} */
export async function fetchAddress(req, res) {
  const userId = req.params.id ?? null;
  const data = await first("select * from `user_addresses` where `user_id` = ? and `default_address` = '1'", [userId]);
  if (!data) return res.json({ status: '0', message: 'data not found' });
  return res.json({
    status: 1,
    user_name: data.name,
    user_mail: data.email,
    user_phone: data.phone,
    user_country: data.country_id,
    user_pincode: data.pincode,
    user_state: data.state,
    user_city: data.city,
    user_area: data.area,
    user_landmark: data.landmark,
    user_location_street: data.address,
    user_id: userId,
  });
}

async function cartStaff(userId) {
  const staff = await first('select `staff_id` from `add_to_carts` where `user_id` = ?', [userId]);
  return staff ? staff.staff_id : null;
}

/** POST /api/checkoutcart (cash on delivery) */
export async function checkoutCartCod(req, res) {
  const userId = input(req, 'user_id');
  const orderId = await orderSubmitApp({
    paymentDetail: null,
    paymentType: 'Cash On Delivery',
    paymentStatus: '0',
    userId,
    billingAddress: input(req, 'shipping_address'),
    shippingAddress: input(req, 'billing_address'),
    advanceAmount: input(req, 'advance_amount'),
    razorpayOrderId: input(req, 'razorpay_order_id'),
    staffId: await cartStaff(userId),
  });
  return res.json({ status: true, massege: 'order successfull', order_id: orderId });
}

/** POST /api/checkoutcartonline */
export async function checkoutCartOnline(req, res) {
  const userId = input(req, 'user_id');
  const orderId = await orderSubmitApp({
    paymentDetail: 'RazorPay',
    paymentType: 'Online Payment',
    paymentStatus: '1',
    userId,
    billingAddress: input(req, 'shipping_address'),
    shippingAddress: input(req, 'billing_address'),
    advanceAmount: 0,
    razorpayOrderId: input(req, 'razorpay_order_id'),
    staffId: await cartStaff(userId),
  });
  return res.json({ status: true, massege: 'order successfull', order_id: orderId });
}

/** POST /api/checkoutcartwallet (broken on PHP 8.1 due to a missing argument; works here) */
export async function checkoutCartWallet(req, res) {
  const userId = input(req, 'user_id');
  const cartTotalValue = await sum('select sum(`total_price`) as aggregate from `add_to_carts` where `user_id` = ?', [userId]);
  const user = await first('select * from `users` where `id` = ?', [userId]);
  if (!user) throw new PhpError('Attempt to read property "wallet_amt" on null');
  if (Number(cartTotalValue) <= Number(user.wallet_amt)) {
    const orderId = await orderSubmitApp({
      paymentDetail: 'null',
      paymentType: 'wallet',
      paymentStatus: '1',
      userId,
      billingAddress: input(req, 'shipping_address'),
      shippingAddress: input(req, 'billing_address'),
      advanceAmount: 0,
    });
    return res.json({ status: true, massege: 'order successfull', order_id: orderId });
  }
  return res.json({ status: false, massege: 'you wallet amount low' });
}

/** GET /api/orderdata/{user_id} */
export async function orderData(req, res) {
  const userId = req.params.user_id;
  const rows = await select(
    'select `order_details`.`id`, `order_details`.`order_id`, `orders`.`order_number` as `invoice_number`, `order_details`.`vendor_id`, `order_details`.`vendor_type`, `order_details`.`product_id`, `order_details`.`variant_id`, `order_details`.`product_name`, `order_details`.`variant_name`, `order_details`.`unit_price`, `order_details`.`mrp`, `order_details`.`payment_status`, `order_details`.`order_status`, `order_details`.`tracking_id` as `track_link`, `order_details`.`delivery_status`, `order_details`.`quantity`, `order_details`.`shipping_type`, `order_details`.`shipping_cost`, `order_details`.`tax_type`, `order_details`.`tax`, `order_details`.`tax_amount`, `order_details`.`created_at`, `order_details`.`updated_at`, `order_details`.`deleted_at`, `order_details`.`user_id`, `order_details`.`product_img`, `order_details`.`order_msg`, `order_details`.`remaining_amount`, `order_details`.`partial_amount`, `product_variants`.`pdf`, `orders`.`shipping_address` from `order_details` inner join `product_variants` on `order_details`.`variant_id` = `product_variants`.`id` inner join `orders` on `orders`.`id` = `order_details`.`order_id` where `order_details`.`user_id` = ? order by `order_details`.`id` desc',
    [userId],
  );
  for (const row of rows) row.shipping_address = jsonDecode(row.shipping_address);
  const orderCount = await count('select * from `orders` inner join `order_details` on `order_details`.`order_id` = `orders`.`id` where `orders`.`user_id` = ?', [userId]);
  return res.json({ data: rows, order_count: orderCount });
}

/** GET /api/cancelorder/{id} */
export async function cancelOrder(req, res) {
  const order = await findOrFail('order_details', 'OrderDetail', req.params.id);
  if ([0, 1, 2].some((s) => looseEq(order.order_status, s))) {
    await update('order_details', { order_status: 4, updated_at: now() }, '`id` = ?', [order.id]);
    return res.json({ status: true, Order_cancel: 1, massage: 'cancel ordered' });
  }
  return res.json({ Order_cancel: 0, status: true });
}

/** GET /api/lastorderget */
export async function lastOrderGet(_req, res) {
  const last = await first('select * from `orders` order by `id` desc');
  const lastNumber = last ? last.order_number : '0000';
  return res.json({ status: '1', ordernumber: padLeft(toInt(lastNumber) + 1, 4) });
}

/** POST /api/direct_order_cancel */
export async function directOrderCancel(req, res) {
  await insert('visited_users', { user_id: input(req, 'user_id'), product_id: input(req, 'product_id'), created_at: now() });
  return res.json({ status: 'success', message: 'Data saved successfully' });
}

/** POST /api/cart_order_cancel */
export async function cartOrderCancel(req, res) {
  const userId = input(req, 'user_id');
  const items = await select('select `product_id` from `add_to_carts` where `add_to_carts`.`user_id` = ?', [userId]);
  for (const item of items) {
    await insert('visited_users', { user_id: userId, product_id: item.product_id, created_at: now() });
  }
  return res.json({ status: 'success', message: 'Data saved successfully' });
}

export { isNumeric };
