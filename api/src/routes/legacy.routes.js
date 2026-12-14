/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  OLD LARAVEL API (routes/api.php) — same paths, methods and response bodies.
 *  The live mobile app calls these. Do not rename or change their output;
 *  new features go in the other routers (/api/auth, /api/admin, …).
 * ─────────────────────────────────────────────────────────────────────────────
 */
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { config } from '../config/env.js';
import * as account from '../controllers/legacy/account.controller.js';
import * as auth from '../controllers/legacy/auth.controller.js';
import * as cart from '../controllers/legacy/cart.controller.js';
import * as catalog from '../controllers/legacy/catalog.controller.js';
import * as content from '../controllers/legacy/content.controller.js';
import * as notify from '../controllers/legacy/notification.controller.js';
import * as order from '../controllers/legacy/order.controller.js';
import * as surveyCtl from '../controllers/legacy/survey.controller.js';
import { legacyForceUpdate } from '../middlewares/legacyForceUpdate.js';
import { legacyInput } from '../middlewares/legacyInput.js';
import { legacySanctum } from '../middlewares/legacySanctum.js';
import { AppError } from '../utils/AppError.js';
import { logger } from '../utils/logger.js';
import { LegacyValidationError } from '../validators/legacy/laravelValidator.js';

const router = Router();

// Laravel 'throttle:api' → 60 requests / minute / IP
const throttle = rateLimit({
  windowMs: 60_000,
  limit: config.legacy.rateLimitPerMinute,
  standardHeaders: 'draft-6',
  legacyHeaders: true,
  handler: (_req, res) => res.status(429).json({ message: 'Too Many Attempts.' }),
});

/** Methods referenced by routes/api.php that do not exist in AppController → Laravel 500 */
const missingMethod = (name) => () => {
  throw new Error(`Method App\\Http\\Controllers\\Api\\AppController::${name} does not exist.`);
};

const def = (method, path, handler) => router[method](path, throttle, legacyInput, handler);

def('get', '/user', [legacySanctum, auth.sanctumUser]);

def('get', '/sendnotificationsend', notify.sendNotification);
def('get', '/lastorderget', order.lastOrderGet);
def('get', '/index', catalog.index);
def('post', '/login', auth.login);
def('post', '/check-mobile', auth.checkMobile);
def('post', '/verify-mobile', auth.verifyMobile);
def('post', '/registration', missingMethod('registration'));
def('get', '/logout', auth.logout);
def('post', '/addtocart', [legacyForceUpdate, cart.addToCart]);
def('post', '/addqtytocart', cart.addQtyToCart);
def('post', '/removeqtycart', cart.removeQtyCart);
def('post', '/removefromcart', cart.removeFromCart);
def('post', '/addtowish', cart.addToWish);
def('post', '/removefromwish', cart.removeFromWish);
def('get', '/productdetails', catalog.productDetails);
def('get', '/showproductasvariant', catalog.showProductAsVariant);
def('post', '/buy-now', order.buyNowSummary);
def('post', '/buynow_caseondelivery', order.buyNowCod);
def('post', '/buynow_online', order.buyNowOnline);
def('post', '/delivery-address', order.deliveryAddress);
def('post', '/coupan-redeem', order.coupanRedeem);
def('post', '/checkoutcart', order.checkoutCartCod);
def('get', '/cancelorder/:id', order.cancelOrder);
def('post', '/checkoutcartonline', order.checkoutCartOnline);
def('post', '/checkoutcartwallet', order.checkoutCartWallet);
def('get', '/categoryProduct/:user_id/:category_id', catalog.categoryProductRoute);
def('post', '/categoryData', catalog.categoryData);
def('get', '/Allcategory/:slug', catalog.allCategory);
def('get', '/Allproduct/:slug', catalog.allProduct);
def('get', '/singleproduct/:id', catalog.singleProduct);
def('get', '/cartData/:id', cart.cartDataRoute);
def('get', '/cartproductbuy/:user_id', missingMethod('cartproductbuy'));
def('get', '/wishlistData/:id', cart.wishlistDataRoute);
def('get', '/cartTotal/:id', cart.cartTotalRoute);
def('get', '/productSearch/:product{/:user_id}', catalog.productSearch);
def('get', '/viewallnewArrival{/:id}', catalog.viewAllNewArrival);
def('get', '/viewalltodaydealProduct{/:id}', catalog.viewAllTodayDeal);
def('get', '/viewallbestProduct{/:id}', catalog.viewAllBest);
def('get', '/viewallfeatureProduct{/:id}', catalog.viewAllFeature);
def('get', '/fetchaddress{/:id}', order.fetchAddress);
def('get', '/fetchcountry', missingMethod('fetchcountry'));
def('get', '/orderdata/:user_id', order.orderData);
def('get', '/categorywise/:id', catalog.categorywise);
def('get', '/mlmlist/:id', account.mlmList);
def('post', '/mlmstore', account.mlmStore);
def('post', '/walletrequestsend', account.walletRequestSend);
def('post', '/walletlist', account.walletList);

def('get', '/galleryshow', catalog.galleryShow);
def('post', '/send-otp', auth.sendOtp);
def('post', '/loginotpvalidate', auth.loginOtpValidate);
def('get', '/whatsapp_credentials', content.whatsappCredentials);
def('get', '/customer_care_number', content.customerCareNumber);
def('post', '/direct_order_cancel', order.directOrderCancel);
def('post', '/cart_order_cancel', order.cartOrderCancel);
def('get', '/adminNotification', content.adminNotification);
def('post', '/ticketsupport', account.ticketSupport);

def('post', '/requisition_survey_form', surveyCtl.requisitionSurveyForm);
def('post', '/customer_feedback', surveyCtl.customerFeedback);
def('post', '/survey_noise', surveyCtl.surveyNoise);
def('post', '/survey_water', surveyCtl.surveyWater);
def('post', '/survey_AAQM', surveyCtl.surveyAaqm);
def('post', '/survey_Emission', surveyCtl.surveyEmission);
def('post', '/survey', surveyCtl.survey);

def('get', '/other-details/:pages', content.otherDetails);

def('get', '/about', content.about);
def('get', '/contact', content.contact);
def('get', '/faqs', content.faqs);
def('get', '/privacy_policy', content.privacyPolicy);
def('get', '/return_policy', content.returnPolicy);
def('get', '/term_conditions', content.termConditions);

def('get', '/url', auth.urlList);
def('post', '/loginpostotp', auth.loginPostOtp);
def('post', '/verifyotppost', [legacyForceUpdate, auth.verifyOtpPost]);
def('post', '/update', auth.updateProfile);
def('post', '/userprofile', auth.userProfile);

def('get', '/send-auto-notification', notify.automaticNotification);
def('get', '/sendautonotificationsend', notify.sendAutoNotification);

/** Laravel 8 (APP_DEBUG=false) JSON error shapes for these routes */
// eslint-disable-next-line no-unused-vars
router.use((err, req, res, _next) => {
  if (err instanceof LegacyValidationError) return res.status(422).json({ message: err.message, errors: err.errors });
  if (err instanceof AppError && err.statusCode < 500) return res.status(err.statusCode).json({ message: err.message });
  logger.error(`[legacy] ${req.method} ${req.originalUrl}: ${err.message}`);
  return res.status(500).json({ message: 'Server Error' });
});

export default router;
