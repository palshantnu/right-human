/**
 * Single-record settings pages: WebsiteContentController (index/update, whatsapp_content, customer_care),
 * PaymentGatewayController, InfoNumberController ("Manage Numbers").
 */
import { AppError, ValidationError } from '../../utils/AppError.js';
import { first, insert, update } from '../../utils/legacy/db.js';
import { now } from '../../utils/legacy/php.js';
import { input } from './crud.js';
import { fileOf, removeUpload, saveUpload } from './files.js';

const pick = (body, keys) => Object.fromEntries(keys.map((k) => [k, input(body, k) ?? null]));

// ── website content (website_contents id 1) ─────────────────────────────────

const WC_TEXT = [
  'site_name',
  'email',
  'phone',
  'address',
  'description',
  'play_store_link',
  'app_store_link',
  'facebook',
  'twitter',
  'instagram',
  'youtube',
  'about_us',
  'privacy_policy',
  'return_policy',
  'user_term_and_condition',
  'vendor_term_and_condition',
  'meta_title',
  'meta_keywords',
  'meta_description',
];

export async function websiteContent() {
  const row = await first('select * from website_contents where id = 1');
  if (!row) throw new AppError('No query results for model [App\\Models\\WebsiteContent] 1', 404);
  return row;
}

export async function saveWebsiteContent(req) {
  const row = await websiteContent();
  const data = pick(req.body, WC_TEXT);
  data.google_plus = input(req.body, 'googleplus') ?? input(req.body, 'google_plus') ?? null;
  for (const key of ['logo', 'favicon', 'admin_logo']) {
    const file = fileOf(req, key);
    if (file) {
      data[key] = await saveUpload(file, 'images/website', { field: key, maxBytes: 2048 * 1024 });
      await removeUpload('images/website', row[key]);
    }
  }
  data.updated_at = now();
  await update('website_contents', data, 'id = 1');
  return { message: 'Website content updated successfully!' };
}

// ── whatsapp / customer care (first row) ────────────────────────────────────

export const whatsapp = () => first('select * from whatsapp_credentials');
export async function saveWhatsapp(body) {
  const row = await whatsapp();
  if (!row) throw new AppError('No matching WhatsApp credentials found.', 404);
  await update('whatsapp_credentials', { name: input(body, 'name') ?? null, number: input(body, 'number') ?? null }, 'id = ?', [row.id]);
  return { message: 'WhatsApp credentials updated successfully.' };
}

export const customerCare = () => first('select * from customercare_number');
export async function saveCustomerCare(body) {
  const row = await customerCare();
  if (!row) throw new AppError('No Customer Care Number found.', 404);
  await update('customercare_number', { number: input(body, 'number') ?? null, created_at: now(), updated_at: now() }, 'id = ?', [row.id]);
  return { message: 'Customer care Number updated successfully.' };
}

// ── payment gateway (RazorPay row) ──────────────────────────────────────────

const mask = (s) => (s ? `${'•'.repeat(Math.max(0, String(s).length - 4))}${String(s).slice(-4)}` : '');

export async function paymentGateway() {
  const row = await first("select * from payment_gateways where gateway_type = 'RazorPay'");
  if (!row) throw new AppError('Payment gateway not found.', 404);
  // the secret never leaves the server; the form shows its last 4 characters
  return { ...row, gateway_secret_key: '', gateway_secret_key_hint: mask(row.gateway_secret_key), has_secret: Boolean(row.gateway_secret_key) };
}

export async function savePaymentGateway(req) {
  const row = await first("select * from payment_gateways where gateway_type = 'RazorPay'");
  if (!row) throw new AppError('Payment gateway not found.', 404);
  const b = req.body;
  const flag = (k) => (input(b, k) && input(b, k) !== '0' && input(b, k) !== 'false' ? 1 : 0);
  const secret = input(b, 'gateway_secret_key') ?? row.gateway_secret_key; // blank = keep the stored secret
  const data = {
    gateway_key: input(b, 'gateway_key') ?? null,
    gateway_secret_key: secret,
    gateway_name: input(b, 'gateway_name') ?? null,
    gateway_desc: input(b, 'gateway_desc') ?? null,
    gateway_color: input(b, 'gateway_color') ?? null,
    activate_for_product: flag('product_checkout'),
    activate_for_service: flag('service_checkout'),
    activate_for_subscription: flag('subscription_package'),
    updated_at: now(),
  };
  if ('gateway_status' in b) data.gateway_status = flag('gateway_status');
  if (!data.gateway_key || !data.gateway_secret_key) data.gateway_status = 0;
  const icon = fileOf(req, 'gateway_icon');
  if (icon) {
    data.gateway_icon = await saveUpload(icon, 'images/paymentgateway', { field: 'gateway_icon', maxBytes: 2048 * 1024 });
    await removeUpload('images/paymentgateway', row.gateway_icon);
  }
  await update('payment_gateways', data, 'id = ?', [row.id]);
  return { message: `Update ${row.gateway_type} successfully!` };
}

// ── info numbers (invoice / order / referral prefixes) ──────────────────────

const INFO = ['prefix_for_invoice', 'length_for_invoice_no', 'prefix_for_order', 'length_for_order_no', 'prefix_for_referral', 'length_for_referral_no'];
export const infoNumber = () => first('select * from info_numbers order by id desc');
export async function saveInfoNumber(body) {
  const row = await infoNumber();
  const data = pick(body, INFO);
  if (row) await update('info_numbers', { ...data, updated_at: now() }, 'id = ?', [row.id]);
  else await insert('info_numbers', { ...data, created_at: now(), updated_at: now() });
  return { message: 'Data saved successfully!' };
}
