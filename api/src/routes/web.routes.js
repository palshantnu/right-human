/**
 * Website API: /api/web/*. Catalog endpoints are public; cart, checkout and account
 * require a JWT from /api/web/auth/verify-otp (Authorization: Bearer <token>).
 */
import { Router } from 'express';
import multer from 'multer';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import * as web from '../controllers/web/web.controller.js';
import { authenticate } from '../middlewares/auth.js';
import * as content from '../services/content.service.js';
import * as referral from '../services/referral.service.js';
import * as pincode from '../services/web/pincode.service.js';
import { LANGUAGES, isLanguage, translateTexts } from '../services/translate.service.js';
import { success } from '../utils/response.js';
import { validate } from '../middlewares/validate.js';
import * as s from '../validators/web.validator.js';
import { error } from '../utils/response.js';

const router = Router();

const otpLimiter = rateLimit({
  windowMs: 15 * 60_000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: (req) => `${ipKeyGenerator(req.ip ?? '')}:${req.body?.mobile ?? ''}`,
  handler: (_req, res) => error(res, 'Too many OTP requests. Please try again later.', 429),
});
const memberUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 2 },
  fileFilter: (_req, file, cb) => cb(null, ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(file.mimetype)),
}).any();

const cache = (seconds) => (_req, res, next) => {
  res.set('Cache-Control', `public, max-age=${seconds}, stale-while-revalidate=${seconds * 4}`);
  next();
};

// catalog (public)
router.get('/home', cache(60), web.home);
router.get('/menu', cache(300), web.menu);
router.get('/products', cache(60), validate(s.listSchema), web.products);
router.get('/products/:type', cache(60), validate(s.listSchema), web.products);
router.get('/category/:slug', cache(300), web.category);
router.get('/product/:variantId', cache(60), web.product);
router.get('/search/suggest', web.suggest);
router.get('/videos', cache(300), web.videos);
router.get('/pages', cache(300), web.pages);
router.get('/sitemap', cache(300), web.sitemap);
router.get('/states', cache(3600), web.states);
// Pincode → city + state for the address forms (website and app)
const pincodeLimiter = rateLimit({ windowMs: 60_000, limit: 30, standardHeaders: 'draft-6', legacyHeaders: false, keyGenerator: (req) => ipKeyGenerator(req.ip) });
router.get('/pincode/:pin', pincodeLimiter, async (req, res) => success(res, await pincode.lookup(req.params.pin)));
// Referral program: partner invite form and referral link check (public)
const applyLimiter = rateLimit({ windowMs: 15 * 60_000, limit: 10, keyGenerator: (req) => ipKeyGenerator(req.ip), handler: (_req, res) => res.status(429).json({ message: 'Too many requests. Please try again later.' }) });
router.get('/referral/invite/:code', async (req, res) => success(res, await referral.inviteInfo(req.params.code)));
router.post('/referral/invite/:code', applyLimiter, async (req, res) => {
  const out = await referral.apply(req.params.code, req.body ?? {});
  return success(res, null, out.message, 201);
});
// Languages: list + translate page / product text (website and app). Built-in words, cache, then Google.
const translateLimiter = rateLimit({ windowMs: 60_000, limit: 120, keyGenerator: (req) => ipKeyGenerator(req.ip), handler: (_req, res) => res.status(429).json({ message: 'Too many requests. Please try again later.' }) });
router.get('/languages', (_req, res) => success(res, LANGUAGES));
router.post('/translate', translateLimiter, async (req, res) => {
  const { lang, texts, format } = req.body ?? {};
  if (!isLanguage(lang)) return error(res, 'Unknown language', 422);
  if (!Array.isArray(texts) || texts.length > 150 || texts.some((t) => typeof t !== 'string' || t.length > 20_000) || texts.reduce((n, t) => n + t.length, 0) > 60_000) {
    return error(res, 'Send up to 150 texts (60,000 characters) at a time', 422);
  }
  return success(res, await translateTexts(texts, lang, { html: format === 'html' }));
});
// Partner link opened by an anonymous visitor (web or app): counts the click and remembers the visitor
const visitLimiter = rateLimit({ windowMs: 60_000, limit: 30, keyGenerator: (req) => ipKeyGenerator(req.ip), handler: (_req, res) => res.status(429).json({ message: 'Too many requests. Please try again later.' }) });
router.post('/referral/visit', visitLimiter, async (req, res) =>
  success(res, await referral.recordVisit({ code: req.body?.code, visitorId: req.body?.visitor_id, source: req.body?.source, ip: req.ip, userAgent: req.get('user-agent') })),
);
router.get('/referral/code/:code', async (req, res) => success(res, await referral.refInfo(req.params.code)));
// Ratings & reviews (shown ones only); customers send theirs below, after login
router.get('/products/:productId/reviews', async (req, res) => success(res, await content.productReviews(Number(req.params.productId) || 0)));

// auth
router.post('/auth/send-otp', otpLimiter, validate(s.sendOtpSchema), web.sendOtp);
router.post('/auth/verify-otp', otpLimiter, validate(s.verifyOtpSchema), web.verifyOtp);

// logged-in user
router.use(authenticate);
router.get('/cart', web.getCart);
router.post('/cart', validate(s.variantBody), web.addCart);
router.patch('/cart/:variantId', validate(s.qtySchema), web.qtyCart);
router.delete('/cart/:variantId', validate(s.variantParam), web.removeCart);
router.get('/wishlist', web.getWishlist);
router.post('/wishlist', validate(s.variantBody), web.addWishlist);
router.delete('/wishlist/:variantId', validate(s.variantParam), web.removeWishlist);

router.get('/addresses', web.listAddresses);
router.post('/addresses', validate(s.addressSchema), web.createAddress);
router.put('/addresses/:id', validate(s.addressUpdateSchema), web.updateAddress);
router.delete('/addresses/:id', validate(s.idParam), web.deleteAddress);

router.post('/checkout/quote', validate(s.quoteSchema), web.quote);
router.post('/checkout/order', validate(s.placeOrderSchema), web.placeOrder);
router.post('/checkout/confirm', validate(s.confirmPaymentSchema), web.confirmPayment);
router.get('/orders/summary/:id', validate(s.idParam), web.orderSummary);

router.post('/products/:productId/reviews', async (req, res) => {
  const out = await content.submitReview(Number(req.params.productId) || 0, req.user, req.body ?? {});
  return success(res, null, out.message, 201);
});

// "Refer & Earn" — data only for approved partners (null for everyone else, so the option stays hidden)
router.get('/account/referral', async (req, res) => success(res, await referral.myReferral(req.user.id)));
router.get('/account', web.dashboard);
router.put('/account/profile', validate(s.profileSchema), web.updateProfile);
router.delete('/account', web.deleteAccount);
router.get('/account/orders', web.orders);
router.get('/account/orders/:id', validate(s.idParam), web.orderDetail);
router.get('/account/orders/:id/pdf', validate(s.idParam), web.orderPdf);
router.post('/account/orders/:id/cancel', validate(s.idParam), web.cancelOrder);
router.post('/account/withdrawals', validate(s.withdrawalSchema), web.withdraw);
router.post('/account/coupons/:id/scratch', validate(s.idParam), web.scratch);
router.post('/account/members', memberUpload, web.createMember);

export default router;
