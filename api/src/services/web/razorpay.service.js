/**
 * Razorpay via its REST API (no SDK). Keys come from the `payment_gateways` table
 * (gateway_type RazorPay, status 1) exactly like the old RazorpayPaymentController,
 * so the admin panel keeps controlling them.
 */
import crypto from 'node:crypto';
import { AppError } from '../../utils/AppError.js';

// Overridable only for automated tests against a local fake gateway.
const API_BASE = (process.env.RAZORPAY_API_BASE || 'https://api.razorpay.com/v1').replace(/\/+$/, '');
import { first } from '../../utils/legacy/db.js';

async function credentials() {
  const gw = await first("select `gateway_key`, `gateway_secret_key` from `payment_gateways` where `gateway_type` = 'RazorPay' and `gateway_status` = '1'");
  if (!gw?.gateway_key || !gw?.gateway_secret_key) throw new AppError('Online payment is not available right now', 503);
  return { key: gw.gateway_key, secret: gw.gateway_secret_key };
}

async function call(method, path, body) {
  const { key, secret } = await credentials();
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: { Authorization: `Basic ${Buffer.from(`${key}:${secret}`).toString('base64')}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(20000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new AppError(data?.error?.description ?? 'Payment gateway error', 502);
  return data;
}

export async function publicKey() {
  return (await credentials()).key;
}

/** amount in rupees; notes carry the checkout context so verify() can trust it */
export function createOrder(amountRupees, receipt, notes) {
  return call('POST', '/orders', {
    amount: Math.round(amountRupees * 100),
    currency: 'INR',
    receipt: String(receipt).slice(0, 40),
    payment_capture: 1,
    notes,
  });
}

export const fetchOrder = (orderId) => call('GET', `/orders/${encodeURIComponent(orderId)}`);

/** Standard checkout signature: HMAC_SHA256(order_id|payment_id, key_secret) */
export async function verifySignature(orderId, paymentId, signature) {
  const { secret } = await credentials();
  const expected = crypto.createHmac('sha256', secret).update(`${orderId}|${paymentId}`).digest('hex');
  const a = Buffer.from(expected);
  const b = Buffer.from(String(signature ?? ''));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
