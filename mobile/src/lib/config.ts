/**
 * App settings. EXPO_PUBLIC_* values are inlined at build time (see .env.example).
 * Defaults match the old app (righthumanapp): https://righthuman.in/api and https://righthuman.in/public/...
 */
const strip = (v: string) => v.replace(/\/+$/, '');

const server = strip(process.env.EXPO_PUBLIC_SERVER_URL || 'https://righthuman.in');

export const config = {
  /** Old Laravel API paths, now served by api/ (legacy.routes.js) with the same paths and bodies. */
  apiUrl: `${server}/api`,
  /** Old Laravel public/ folder (product images, sliders, PDFs). */
  publicUrl: strip(process.env.EXPO_PUBLIC_ASSET_URL || `${server}/public`),
  /**
   * Razorpay PUBLIC key id (safe to ship; the old app used the same one). For buy-now the key
   * from the buy-now API (payment_gateway.gateway_key) wins. Never put the key secret here.
   */
  razorpayKey: process.env.EXPO_PUBLIC_RAZORPAY_KEY || 'rzp_live_HWHGlIbXHqGJTr',
  siteUrl: strip(process.env.EXPO_PUBLIC_SITE_URL || 'https://righthuman.in'),
};
