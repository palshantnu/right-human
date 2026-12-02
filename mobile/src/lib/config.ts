/**
 * App settings. Defaults match the old app (righthumanapp): https://righthuman.in/api and
 * https://righthuman.in/public/... To point a build at staging, change SERVER below
 * (e.g. 'https://api.righthumanproduct.com').
 */
const SERVER = 'https://righthuman.in';
const SITE = 'https://righthuman.in';

export const config = {
  /** Old Laravel API paths, now served by api/ (legacy.routes.js) with the same paths and bodies. */
  apiUrl: `${SERVER}/api`,
  /** Old Laravel public/ folder (product images, sliders, PDFs). */
  publicUrl: `${SERVER}/public`,
  /**
   * Razorpay PUBLIC key id (safe to ship; the old app used the same one). For buy-now the key
   * from the buy-now API (payment_gateway.gateway_key) wins. Never put the key secret here.
   */
  razorpayKey: 'rzp_live_HWHGlIbXHqGJTr',
  siteUrl: SITE,
  /** Keep in step with android versionName / iOS MARKETING_VERSION. */
  appVersion: '2.0.0',
};
