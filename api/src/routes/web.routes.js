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

router.get('/account', web.dashboard);
router.put('/account/profile', validate(s.profileSchema), web.updateProfile);
router.delete('/account', web.deleteAccount);
router.get('/account/orders', web.orders);
router.get('/account/orders/:id', validate(s.idParam), web.orderDetail);
router.post('/account/orders/:id/cancel', validate(s.idParam), web.cancelOrder);
router.post('/account/withdrawals', validate(s.withdrawalSchema), web.withdraw);
router.post('/account/coupons/:id/scratch', validate(s.idParam), web.scratch);
router.post('/account/members', memberUpload, web.createMember);

export default router;
