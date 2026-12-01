/**
 * POS billing — ProductController::pos_store, updateStock, getUserDetails.
 * Body (JSON): {
 *   user_phone, user_name, user_mail, customer_address, user_city, user_pincode,
 *   shipping_{name,phone,email,address,city,pincode}, payment_mode (cash|bank|upi), bank, upi, utrnumber,
 *   list_unlist ('list' | 'unlist'), advance_amount,
 *   items: [{ category, product_id | product_name, quantity, mrp, tax }]
 * }
 * Per-line amounts are worked out exactly like the old form's JavaScript (MRP includes tax).
 */
import crypto from 'node:crypto';
import { legacyPool } from '../../config/legacyDb.js';
import { ValidationError } from '../../utils/AppError.js';
import { first } from '../../utils/legacy/db.js';
import { now, padLeft } from '../../utils/legacy/php.js';
import { input } from './crud.js';

export function customerByPhone(phone) {
  return first('select * from user_addresses where phone = ?', [phone]);
}

const round2 = (n) => Math.round(n * 100) / 100;

/** calculateTotal(): base cost = MRP / (1 + tax%), tax = MRP − base, totals × qty */
export function lineAmounts(mrp, taxPercent, qty) {
  const m = Number(mrp) || 0;
  const t = Number(taxPercent) || 0;
  const q = Number(qty) || 0;
  const basePerUnit = m / (1 + t / 100);
  return { tax_amount: round2((m - basePerUnit) * q), cost_price: round2(basePerUnit * q), total_price: round2(m * q) };
}

function randomString(len) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const bytes = crypto.randomBytes(len);
  return Array.from(bytes, (b) => chars[b % chars.length]).join('');
}

export async function createPosOrder(body, staffId) {
  const v = (k) => input(body, k);
  const listed = v('list_unlist');
  const items = Array.isArray(body.items) ? body.items : [];
  const errors = {};
  if (!v('user_phone')) errors.user_phone = ['The phone field is required.'];
  if (!v('user_name')) errors.user_name = ['The full name field is required.'];
  if (!['list', 'unlist'].includes(listed)) errors.list_unlist = ['Select List or UnList.'];
  if (!['cash', 'bank', 'upi'].includes(v('payment_mode'))) errors.payment_mode = ['Select a payment mode.'];
  const lines = items
    .map((it) => ({
      category: input(it, 'category'),
      product_id: input(it, 'product_id'),
      product_name: input(it, 'product_name'),
      quantity: Number(input(it, 'quantity') ?? 0),
      mrp: Number(input(it, 'mrp') ?? 0),
      tax: Number(input(it, 'tax') ?? 0),
    }))
    .filter((it) => (listed === 'list' ? it.product_id : it.product_name) && it.quantity > 0);
  if (!lines.length) errors.items = ['Add at least one product.'];
  if (Object.keys(errors).length) throw new ValidationError(errors);

  const conn = await legacyPool.getConnection();
  const q = async (sql, params = []) => (await conn.query(sql, params))[0];
  try {
    await conn.beginTransaction();
    const ts = now();

    // customer: update by phone or create (users + user_addresses)
    const [user] = await q('select id from users where phone = ? limit 1', [v('user_phone')]);
    let userId;
    if (user) {
      userId = user.id;
      await q('update users set name = ?, phone = ?, updated_at = ? where id = ?', [v('user_name'), v('user_phone'), ts, userId]);
      const [addr] = await q('select id from user_addresses where user_id = ? limit 1', [userId]);
      const addrData = [v('user_name'), v('user_phone'), v('user_city'), v('customer_address'), v('user_pincode'), ts];
      if (addr) await q('update user_addresses set name = ?, phone = ?, city = ?, address = ?, pincode = ?, updated_at = ? where id = ?', [...addrData, addr.id]);
      else await q('insert into user_addresses (name, phone, city, address, pincode, updated_at, user_id) values (?, ?, ?, ?, ?, ?, ?)', [...addrData, userId]);
    } else {
      const res = await q('insert into users (name, phone, created_at, updated_at) values (?, ?, ?, ?)', [v('user_name'), v('user_phone'), ts, ts]);
      userId = res.insertId;
      await q('insert into user_addresses (user_id, name, phone, city, address, pincode, created_at, updated_at) values (?, ?, ?, ?, ?, ?, ?, ?)', [
        userId,
        v('user_name'),
        v('user_phone'),
        v('user_city'),
        v('customer_address'),
        v('user_pincode'),
        ts,
        ts,
      ]);
    }

    const tempInvoice = `RightHuman${ts.slice(0, 4)}${randomString(16)}`;
    const [last] = await q('select order_number from orders order by id desc limit 1 for update');
    const orderNumber = last?.order_number ? padLeft(String(Number.parseInt(last.order_number, 10) + 1), 4, '0') : '0272';

    const amounts = lines.map((l) => ({ ...l, ...lineAmounts(l.mrp, l.tax, l.quantity) }));
    const grandTotal = round2(amounts.reduce((s, l) => s + l.total_price, 0));
    const partial = Number(v('advance_amount') ?? 0) || 0;
    const billing = {
      user_name: v('user_name'),
      user_phone: v('user_phone'),
      user_mail: v('user_mail'),
      user_country: v('user_country'),
      user_state: v('user_state'),
      user_city: v('user_city'),
      user_area: v('customer_address'),
      user_pincode: v('user_pincode'),
      user_landmark: v('user_landmark'),
      user_location_street: v('user_location_street'),
    };
    const shipping = {
      shipping_name: v('shipping_name'),
      shipping_phone: v('shipping_phone'),
      shipping_email: v('shipping_email'),
      shipping_country: v('shipping_country'),
      shipping_state: v('shipping_state'),
      shipping_city: v('shipping_city'),
      shipping_area: v('shipping_area'),
      shipping_pincode: v('shipping_pincode'),
      shipping_address: v('shipping_address'),
      shipping_address_type: v('shipping_address_type'),
      shipping_landmark: v('shipping_landmark'),
      shipping_street: v('shipping_street'),
    };
    const paytmId = v('payment_mode') === 'bank' ? v('bank') : v('payment_mode') === 'upi' ? v('upi') : null;
    const orderRes = await q(
      `insert into orders (user_id, staff_id, order_number, temp_invoice, billing_address, shipping_address, grand_total, partial_amount,
        remaining_amount, payment_type, payment_status, currency, online_offline, liststatus, payment_mode, utrnumber, paytm_id, websitestatus,
        created_at, updated_at) values (?, ?, ?, ?, ?, ?, ?, ?, ?, 'POS', 1, '₹', 'offline', ?, ?, ?, ?, 2, ?, ?)`,
      [
        userId,
        String(staffId),
        orderNumber,
        tempInvoice,
        JSON.stringify(billing),
        JSON.stringify(shipping),
        Math.round(grandTotal),
        String(partial),
        String(round2(grandTotal - partial)),
        listed === 'list' ? 1 : 0,
        v('payment_mode'),
        v('utrnumber'),
        paytmId || '0',
        ts,
        ts,
      ],
    );
    const orderId = orderRes.insertId;

    for (const l of amounts) {
      const unitPrice = l.quantity > 0 ? l.cost_price / l.quantity : 0;
      if (listed === 'list') {
        const [product] = await q('select * from products where id = ?', [l.product_id]);
        const [category] = await q('select section_name from manage_sections where id = ?', [l.category]);
        const [variant] = await q('select * from product_variants where product_id = ? order by id limit 1', [l.product_id]);
        await q(
          `insert into order_details (user_id, order_id, invoice_number, product_id, variant_id, product_name, variant_name, unit_price, mrp,
            quantity, gst, payment_status, vendor_id, order_status, gst_amount, created_at, updated_at) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, 0, ?, ?, ?)`,
          [
            userId,
            orderId,
            tempInvoice,
            l.product_id,
            variant?.id ?? null,
            product?.name ?? null,
            category?.section_name ?? null,
            Math.round(unitPrice),
            Math.round(l.total_price),
            l.quantity,
            Math.round(l.tax),
            product?.vendor_id ?? 0,
            Math.round(l.tax_amount),
            ts,
            ts,
          ],
        );
        if (variant) await updateStock(q, variant, l.quantity, ts);
      } else {
        await q(
          `insert into order_details (user_id, order_id, invoice_number, category_name, product_name, variant_name, unit_price, mrp, quantity,
            gst, payment_status, vendor_id, order_status, gst_amount, liststatus, created_at, updated_at) values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0, ?, 0, ?, ?)`,
          [userId, orderId, tempInvoice, l.category, l.product_name, l.product_name, Math.round(unitPrice), Math.round(l.total_price), l.quantity, Math.round(l.tax), Math.round(l.tax_amount), ts, ts],
        );
      }
    }
    await conn.commit();
    return { id: orderId, order_number: orderNumber, message: `Order placed successfully! Invoice: ${tempInvoice}` };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

/** updateStock(): reduce stock, log the sale, add low-stock / fast / slow-selling alerts. */
async function updateStock(q, variant, qty, ts) {
  const newStock = Math.max(0, Number(variant.stock) - qty);
  await q('update product_variants set stock = ? where id = ?', [newStock, variant.id]);
  await q('insert into sales (product_id, quantity, created_at) values (?, ?, ?)', [variant.product_id, qty, ts]);
  const alert = (type, message) => q('insert into stock_alerts (product_id, alert_type, message, created_at) values (?, ?, ?, ?)', [variant.product_id, type, message.slice(0, 100), ts]);
  if (newStock <= 5) await alert('low_variant_stock', `Stock is low for variant ID ${variant.id}. Only ${newStock} left.`);
  const [today] = await q('select coalesce(sum(quantity), 0) as n from sales where product_id = ? and date(created_at) = ?', [variant.product_id, ts.slice(0, 10)]);
  if (Number(today.n) > 50) await alert('high_selling_product', `Product ID ${variant.product_id} is selling fast! Sold ${today.n} units today.`);
  const weekAgo = new Date(`${ts.slice(0, 10)}T00:00:00Z`);
  weekAgo.setUTCDate(weekAgo.getUTCDate() - 7);
  const [week] = await q('select coalesce(sum(quantity), 0) as n from sales where product_id = ? and date(created_at) >= ?', [
    variant.product_id,
    weekAgo.toISOString().slice(0, 10),
  ]);
  if (Number(week.n) < 5) await alert('low_selling_product', `Product ID ${variant.product_id} is selling very slowly! Only ${week.n} units sold in the last 7 days.`);
}
