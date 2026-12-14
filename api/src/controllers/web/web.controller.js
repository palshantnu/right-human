/** Website API (/api/web/*). Catalog is public; everything else uses the logged-in user (JWT). */
import * as account from '../../services/web/account.service.js';
import * as addresses from '../../services/web/address.service.js';
import * as auth from '../../services/web/auth.service.js';
import * as cart from '../../services/web/cart.service.js';
import * as catalog from '../../services/web/catalog.service.js';
import * as checkout from '../../services/web/checkout.service.js';
import { success } from '../../utils/response.js';

const uid = (req) => Number(req.user.id);
const v = (req) => req.validated ?? {};

// ── catalog (public, cacheable) ─────────────────────────────────────────────
export const home = async (_req, res) => success(res, await catalog.home());
export const menu = async (_req, res) => success(res, await catalog.menu());
export const products = async (req, res) =>
  success(res, await catalog.productList({ type: req.params.type ?? 'new-arrival', q: v(req).query?.q, sort: v(req).query?.sort }));
export const category = async (req, res) => success(res, await catalog.category(req.params.slug));
export const product = async (req, res) => success(res, await catalog.productDetail(req.params.variantId));
export const suggest = async (req, res) => success(res, await catalog.suggest(String(req.query.q ?? '').slice(0, 100)));
export const videos = async (_req, res) => success(res, await catalog.galleryVideos());
export const pages = async (_req, res) => success(res, await catalog.pages());
export const sitemap = async (_req, res) => success(res, await catalog.sitemapEntries());
export const states = async (_req, res) => success(res, await catalog.states());

// ── auth ───────────────────────────────────────────────────────────────────
export const sendOtp = async (req, res) => success(res, await auth.sendOtp(v(req).body.mobile), 'OTP sent successfully.');
export const verifyOtp = async (req, res) => success(res, await auth.verifyOtp(v(req).body.mobile, v(req).body.otp, v(req).body.ref_code, v(req).body.visitor_id), 'Login successful.');

// ── cart & wishlist ────────────────────────────────────────────────────────
export const getCart = async (req, res) => success(res, await cart.getCart(uid(req)));
export const addCart = async (req, res) =>
  success(res, await cart.addToCart(uid(req), { variantId: v(req).body.variant_id, staffId: v(req).body.staff_id }), 'Added to cart');
export const qtyCart = async (req, res) =>
  success(res, await cart.changeQuantity(uid(req), v(req).params.variantId, v(req).body.action === 'inc' ? 1 : -1));
export const removeCart = async (req, res) => success(res, await cart.removeFromCart(uid(req), v(req).params.variantId), 'Removed from cart');
export const getWishlist = async (req, res) => success(res, await cart.getWishlist(uid(req)));
export const addWishlist = async (req, res) => success(res, await cart.addToWishlist(uid(req), v(req).body.variant_id), 'Added to wishlist');
export const removeWishlist = async (req, res) => success(res, await cart.removeFromWishlist(uid(req), v(req).params.variantId), 'Removed from wishlist');

// ── addresses ──────────────────────────────────────────────────────────────
export const listAddresses = async (req, res) => success(res, await addresses.list(uid(req)));
export const createAddress = async (req, res) => success(res, await addresses.create(uid(req), v(req).body), 'Address saved successfully!', 201);
export const updateAddress = async (req, res) =>
  success(res, await addresses.updateAddress(uid(req), v(req).params.id, v(req).body), 'Address updated successfully!');
export const deleteAddress = async (req, res) => {
  await addresses.removeAddress(uid(req), v(req).params.id);
  return success(res, null, 'Address deleted successfully!');
};

// ── checkout ───────────────────────────────────────────────────────────────
export const quote = async (req, res) => {
  const b = v(req).body;
  return success(res, await checkout.quote(uid(req), { mode: b.mode, variantId: b.variant_id, coupon: b.coupon }));
};
export const placeOrder = async (req, res) => {
  const b = v(req).body;
  return success(res, await checkout.placeOrder(uid(req), { mode: b.mode, variantId: b.variant_id, addressId: b.address_id, payment: b.payment, coupon: b.coupon, staffId: b.staff_id }));
};
export const confirmPayment = async (req, res) => success(res, await checkout.confirmPayment(uid(req), v(req).body), 'Payment successful');
export const orderSummary = async (req, res) => success(res, await checkout.orderSummary(uid(req), v(req).params.id));

// ── account ────────────────────────────────────────────────────────────────
export const dashboard = async (req, res) => success(res, await account.dashboard(uid(req)));
export const orders = async (req, res) => success(res, await account.orders(uid(req), { page: Number(req.query.page) || 1 }));
export const orderDetail = async (req, res) => success(res, await account.orderDetail(uid(req), v(req).params.id));
export const orderPdf = async (req, res) => {
  const file = await account.orderPdf(uid(req), v(req).params.id);
  res.download(file.path, file.name);
};
export const cancelOrder = async (req, res) => success(res, await account.cancelOrder(uid(req), v(req).params.id), 'Order cancelled');
export const withdraw = async (req, res) => success(res, await account.requestWithdrawal(uid(req), v(req).body), 'Wallet request send Successfully', 201);
export const scratch = async (req, res) => success(res, await account.scratchCoupon(uid(req), v(req).params.id));
export const updateProfile = async (req, res) => success(res, await account.updateProfile(uid(req), v(req).body), 'Profile updated');
export const deleteAccount = async (req, res) => success(res, await account.deleteAccount(uid(req)), 'Your account has been deleted');
export const createMember = async (req, res) => success(res, await account.createMember(uid(req), req.body ?? {}, req.files ?? []), 'Member added successfully', 201);
