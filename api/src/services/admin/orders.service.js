/**
 * Admin orders — port of OrderController (index, search_order, orderstatuslist, poslist, index1,
 * invoiceprint, orderprocess, updatetracklink, tracklinkdata, assignstaffupdate, ordercommisionupdate,
 * destroy, cancel_orders) and AdminLoginController::adminDashboard.
 */
import { config } from '../../config/env.js';
import { legacyPool } from '../../config/legacyDb.js';
import { AppError, ValidationError } from '../../utils/AppError.js';
import { first, select, update, remove, count, sum } from '../../utils/legacy/db.js';
import { num, now } from '../../utils/legacy/php.js';
import { logger } from '../../utils/logger.js';
import { bulkSend } from '../legacy/firebase.service.js';
import { sendOrderStatusSms } from '../legacy/sms.service.js';

/** order_status → text used in notifications/SMS (orderprocess $statusMap) */
const STATUS_MAP = { 0: 'Pending', 1: 'Order Placed', 2: 'Ready to Shipped', 3: 'Delivered', 4: 'Declined', 5: 'Completed' };

/** adminOrderStatus() */
export function adminOrderStatus(status) {
  return (
    { 1: 'Order Processing - By Admin', 2: 'Order On Delivery - By Admin', 3: 'Order Delivered - By Admin', 4: 'Order Declined - By Admin', 5: 'Order Completed - By Admin' }[
      Number(status)
    ] ?? 'Pending'
  );
}

// ── dashboard ────────────────────────────────────────────────────────────────

export async function dashboard() {
  const [totalProducts, totalOrders, totalUsers, totalVendors, totalStaff, totalManager, todaySale, totalSale] = await Promise.all([
    count('select * from `products`'),
    count('select * from `orders`'),
    count('select * from `users`'),
    count('select * from `vendors`'),
    count('select * from `users` where `type` = 4'),
    count('select * from `users` where `type` = 5'),
    // whereDate('created_at', Carbon::today()) — "today" in the app timezone, compared on the stored value
    sum('select sum(`grand_total`) as aggregate from `orders` where date(`created_at`) = ?', [now().slice(0, 10)]),
    sum('select sum(`grand_total`) as aggregate from `orders`'),
  ]);
  return {
    total_products: totalProducts,
    total_orders: totalOrders,
    total_users: totalUsers,
    total_vendors: totalVendors,
    total_staff: totalStaff,
    total_manager: totalManager,
    today_sale: num(todaySale),
    total_sale: num(totalSale),
  };
}

// ── list ─────────────────────────────────────────────────────────────────────

const LIST_SELECT = `select orders.*, users.name, users.phone,
  (select count(*) from order_details od where od.order_id = orders.id) as total_item,
  staff.name as staff_name,
  addbanks.bankname as bank_bankname, addbanks.account_number as bank_account_number, addbanks.ifsccode as bank_ifsccode,
  addbanks.paymentmode as bank_paymentmode, addbanks.upi_id as bank_upi_id, addbanks.upiname as bank_upiname, addbanks.id as bank_id
  from orders
  inner join users on orders.user_id = users.id
  left join users as staff on staff.id = orders.staff_id
  left join addbanks on addbanks.id = orders.paytm_id`;

/**
 * scope: all (index) | online | offline (orderstatuslist) | pos (poslist).
 * q: search_order (phone, order number or a line's track number).
 */
export async function listOrders({ scope = 'all', q = '', page = 1, perPage = 25 }) {
  const where = [];
  const params = [];
  if (scope === 'online' || scope === 'offline') {
    // orderstatuslist: Auth::user()->staff_id never exists on users, so the old code always used whereNotNull(staff_id)
    where.push('orders.online_offline = ?', 'orders.staff_id is not null');
    params.push(scope);
  } else if (scope === 'pos') {
    where.push("orders.payment_type = 'POS'");
  }
  if (q) {
    const like = `%${q}%`;
    where.push(
      '(users.phone like ? or orders.order_number like ? or exists (select 1 from order_details d where d.order_id = orders.id and d.tracknumber like ?))',
    );
    params.push(like, like, like);
  }
  const whereSql = where.length ? ` where ${where.join(' and ')}` : '';
  const total = await count(`select orders.id from orders inner join users on orders.user_id = users.id${whereSql}`, params);
  const rows = await select(`${LIST_SELECT}${whereSql} order by orders.id desc limit ? offset ?`, [...params, perPage, (page - 1) * perPage]);
  return { rows: rows.map(listRow), total, page, perPage };
}

function listRow(r) {
  const {
    billing_address: _b,
    shipping_address: _s,
    bank_bankname,
    bank_account_number,
    bank_ifsccode,
    bank_paymentmode,
    bank_upi_id,
    bank_upiname,
    bank_id,
    ...order
  } = r;
  return {
    ...order,
    total_item: Number(order.total_item),
    bank:
      order.payment_type === 'POS' && bank_id
        ? {
            bankname: bank_bankname,
            account_number: bank_account_number,
            ifsccode: bank_ifsccode,
            paymentmode: bank_paymentmode,
            upi_id: bank_upi_id,
            upiname: bank_upiname,
          }
        : null,
  };
}

export function staffList() {
  return select('select id, name, email, phone from users where type = 4 and deleted_at is null order by name');
}

// ── detail / invoice ─────────────────────────────────────────────────────────

function parseJson(text) {
  try {
    return text ? JSON.parse(text) : null;
  } catch {
    return null;
  }
}

/** Billing/shipping exactly as suborders.blade.php picks the keys (website vs app order JSON). */
function addresses(order) {
  const b = parseJson(order.billing_address) ?? {};
  const s = parseJson(order.shipping_address) ?? {};
  const isWebsiteOrder = Number(order.websitestatus) === 0 || Number(order.websitestatus) === 2;
  const pick = (web, app) => (isWebsiteOrder ? b[web] : b[app]) ?? '';
  const billing = {
    name: pick('user_name', 'billing_name'),
    area: pick('user_area', 'billing_area'),
    city: pick('user_city', 'billing_city'),
    state: pick('user_state', 'billing_state'),
    country: pick('user_country', 'billing_country'),
    pincode: pick('user_pincode', 'billing_pincode'),
    phone: pick('user_phone', 'billing_phone'),
    email: pick('user_mail', 'billing_email'),
    address: !isWebsiteOrder ? (b.billing_address ?? b.billing_area ?? '') : (b.user_area ?? ''),
  };
  const shippingFromApp = Number(order.websitestatus) === 1 || Number(order.websitestatus) === 2;
  const shipping = shippingFromApp
    ? {
        name: s.shipping_name ?? '',
        area: s.shipping_area ?? '',
        city: s.shipping_city ?? '',
        address: s.shipping_address ?? '',
        state: s.shipping_state ?? '',
        country: s.shipping_country ?? '',
        pincode: s.shipping_pincode ?? '',
        phone: s.shipping_phone ?? '',
        email: s.shipping_email ?? '',
      }
    : {
        name: s.user_name ?? '',
        area: s.user_area ?? '',
        city: s.user_city ?? '',
        address: '',
        state: s.user_state ?? '',
        country: s.user_country ?? '',
        pincode: s.user_pincode ?? '',
        phone: s.user_phone ?? '',
        email: s.user_mail ?? '',
      };
  return { billing, shipping };
}

/** Order::findOrFail (Order model has no SoftDeletes) */
async function findOrder(id) {
  const order = await first('select * from `orders` where `orders`.`id` = ?', [id]);
  if (!order) throw new AppError(`No query results for model [App\\Models\\Order] ${id}`, 404);
  return order;
}

/**
 * index1 (screen) + invoiceprint (print) in one payload. The two old pages computed totals
 * slightly differently; both sets are returned so each page shows exactly what it showed before.
 */
export async function orderDetail(id) {
  const order = await findOrder(id);
  const lines = await select('select * from `order_details` where `order_id` = ?', [id]);
  const user = await first('select id, name, phone, email from users where id = ?', [order.user_id]);
  const wc = await first('select site_name, logo, address, phone, email from `website_contents`');

  const productIds = [...new Set(lines.map((l) => l.product_id).filter((v) => v !== null))];
  const products = productIds.length
    ? await select(`select id, advance_amount from products where id in (${productIds.map(() => '?').join(',')})`, productIds)
    : [];
  const advanceOf = new Map(products.map((p) => [p.id, num(p.advance_amount)]));
  const advanceSum = lines.reduce((acc, l) => acc + (advanceOf.get(l.product_id) ?? 0), 0);

  const sumOf = (key) => lines.reduce((acc, l) => acc + num(l[key]), 0);
  const tax = sumOf('tax_amount');
  const shipping = sumOf('shipping_cost');
  const gstAmount = sumOf('gst_amount');
  const partial = num(order.partial_amount);
  const coupon = order.code !== null && order.code !== '' ? num(order.coupon_discount) : 0;
  const isPos = order.payment_type === 'POS';

  // index1: subtotal = Σ unit_price × qty; advance only when liststatus == 1
  const screenSubtotal = lines.reduce((acc, l) => acc + num(l.unit_price) * num(l.quantity), 0);
  const screenAdvance = Number(order.liststatus) === 1 ? advanceSum : 0;
  const screenRemaining = screenSubtotal - screenAdvance;
  // invoiceprint: subtotal = Σ unit_price (no qty); advance always
  const invoiceSubtotal = sumOf('unit_price');
  const invoiceRemaining = invoiceSubtotal - advanceSum;

  const totals = (subtotal, advance, remaining) => ({
    subtotal,
    advance_amount: advance,
    remaining_amount: remaining,
    tax,
    gst_amount: gstAmount,
    shipping,
    partial_amount: partial,
    coupon_code: order.code || null,
    coupon_amount: coupon,
    pos_total: subtotal + gstAmount,
    total_due: isPos ? subtotal + tax + shipping + gstAmount - partial : gstAmount + remaining + tax + shipping - coupon,
  });

  const { billing_address: _b, shipping_address: _s, ...orderFields } = order;
  return {
    order: { ...orderFields, customer: user },
    website: wc,
    ...addresses(order),
    lines: lines.map((l) => ({ ...l, line_total: num(l.unit_price) * num(l.quantity) })),
    tax_percent: lines[0]?.tax ?? null,
    gst_percent: lines[0]?.gst ?? null,
    invoice_number: lines[0]?.invoice_number ?? null,
    screen_totals: totals(screenSubtotal, screenAdvance, screenRemaining),
    invoice_totals: totals(invoiceSubtotal, advanceSum, invoiceRemaining),
  };
}

// ── actions ──────────────────────────────────────────────────────────────────

const intIn = (value, allowed) => allowed.includes(Number(value)) && String(value).trim() !== '';

/** orderprocess: status update on order + all lines, then Firebase push per line and one SMS. */
export async function processOrder(id, { payment_status, order_status, track_link }) {
  const errors = {};
  if (!intIn(payment_status, [0, 1])) errors.payment_status = ['The payment status field is invalid.'];
  if (!intIn(order_status, [0, 1, 2, 3, 4, 5])) errors.order_status = ['The order status field is invalid.'];
  if (Object.keys(errors).length) throw new ValidationError(errors);

  const order = await first(
    'select orders.*, users.name as user_name, users.phone as user_phone, users.device_token from orders inner join users on orders.user_id = users.id where orders.id = ?',
    [id],
  );
  if (!order) throw new AppError('Order not found.', 404);

  const statusText = STATUS_MAP[Number(order_status)] ?? 'Unknown';
  const statusMsg = adminOrderStatus(order_status);
  await update(
    'orders',
    {
      payment_status: Number(payment_status),
      u_order_status: Number(order_status),
      order_status_msg: statusMsg,
      track_link: track_link ?? null,
      updated_at: now(),
    },
    '`id` = ?',
    [id],
  );
  await update(
    'order_details',
    { payment_status: Number(payment_status), order_status: Number(order_status), order_msg: statusMsg },
    '`order_id` = ?',
    [id],
  );

  const lines = await select('select * from `order_details` where `order_id` = ?', [id]);
  // Notifications are best-effort, like the old code (failures only logged); not awaited by the request.
  notifyCustomer(order, lines, statusText).catch((err) => logger.warn(`order ${id} notify failed: ${err.message}`));
  return { message: 'Order updated and notifications sent successfully.' };
}

async function notifyCustomer(order, lines, statusText) {
  if (order.device_token) {
    for (const line of lines) {
      try {
        const product = await first('select name from products where id = ?', [line.product_id]);
        const variant = await first('select product_img from product_variants where product_id = ?', [line.product_id]);
        const image = `${config.legacy.appUrl}/public/product/images1/${variant?.product_img ?? 'default.jpg'}`;
        await bulkSend([order.device_token], `RightHuman - ${product?.name ?? 'Product'}`, statusText, image);
      } catch (err) {
        logger.warn(`order ${order.id} firebase: ${err.message}`);
      }
    }
  }
  if (order.user_phone) {
    try {
      await sendOrderStatusSms(order.user_phone, order.order_number ?? 'ORD123', statusText, lines[0]?.tracking_id ?? 'TRACK123');
    } catch (err) {
      logger.error(`SMS Sending Failed: ${err.message}`);
    }
  }
}

/** updatetracklink: one order line's tracking link + number */
export async function updateTrack(detailId, { tracklink, tracknumber }) {
  const affected = await update('order_details', { tracking_id: tracklink ?? null, tracknumber: tracknumber ?? null }, '`id` = ?', [detailId]);
  if (!affected) throw new AppError('Tracking ID not found', 404);
  return { message: 'Track link update' };
}

/** assignstaffupdate */
export async function assignStaff(orderId, staffId) {
  if (!orderId || !staffId) throw new ValidationError({ staff_id: ['Invalid staff or order selection.'] }, 'Invalid staff or order selection.');
  const staff = await first('select id from users where id = ? and type = 4', [staffId]);
  if (!staff) throw new ValidationError({ staff_id: ['Invalid staff or order selection.'] }, 'Invalid staff or order selection.');
  await findOrder(orderId);
  await update('orders', { staff_id: String(staffId), updated_at: now() }, '`id` = ?', [orderId]);
  return { message: 'Staff assigned successfully.' };
}

/**
 * ordercommisionupdate: upsert excelcommision + mark the order paid/unpaid.
 * The old code updated EVERY order of the customer (where user_id); this updates only this order.
 */
export async function updateCommission(orderId, { commission_amount }) {
  const order = await findOrder(orderId);
  const amount = String(commission_amount ?? '').trim();
  if (amount === '' || Number.isNaN(Number(amount)) || Number(amount) < 0) {
    throw new ValidationError({ commission_amount: ['The commission amount must be a number of at least 0.'] });
  }
  if (!order.staff_id) throw new ValidationError({ staff_id: ['The staff id field is required.'] });
  const status = Number(amount) > 0 ? 0 : 1;

  const conn = await legacyPool.getConnection();
  try {
    await conn.beginTransaction();
    const [existing] = await conn.query(
      'select id from excelcommision where user_id = ? and order_id = ? and staff_id = ? limit 1',
      [order.user_id, order.id, order.staff_id],
    );
    if (existing.length) {
      await conn.query('update excelcommision set commission_amount = ? where id = ?', [amount, existing[0].id]);
    } else {
      await conn.query('insert into excelcommision (user_id, order_id, staff_id, commission_amount, created_at) values (?, ?, ?, ?, ?)', [
        order.user_id,
        order.id,
        order.staff_id,
        amount,
        now(),
      ]);
    }
    await conn.query('update orders set staffpercent = ?, status = ? where id = ?', [Math.trunc(Number(amount)), status, order.id]);
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
  return { message: 'Commission inserted or updated successfully!' };
}

/** destroy: lines first, then the order */
export async function deleteOrder(id) {
  await findOrder(id);
  await remove('order_details', '`order_id` = ?', [id]);
  await remove('orders', '`id` = ?', [id]);
  return { message: 'Delete Successfully' };
}

// ── cancel orders (visited_users) ────────────────────────────────────────────

export async function cancelOrders({ page = 1, perPage = 50 }) {
  const base = `from visited_users
    inner join product_variants on product_variants.product_id = visited_users.product_id
    inner join users on users.id = visited_users.user_id`;
  const total = await count(`select * ${base}`);
  const rows = await select(
    `select users.name, users.phone, product_variants.variant_name, product_variants.unit_price, product_variants.product_img, visited_users.created_at
     ${base} order by visited_users.created_at desc limit ? offset ?`,
    [perPage, (page - 1) * perPage],
  );
  return { rows, total, page, perPage };
}
