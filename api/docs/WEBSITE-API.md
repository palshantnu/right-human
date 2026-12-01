# Website functionality on Node (Phase 2)

The public website (Next.js) now has the old Laravel website's functionality, using the same database and
the same old URLs. The website talks to `/api/web/*`. Unlike the old app API, everything that touches a
customer's data needs a login token (JWT from OTP login), so one user can never read or change another
user's cart, orders, addresses or wallet.

Code: `src/routes/web.routes.js` → `src/controllers/web/web.controller.js` → `src/services/web/*`.

## Old feature → new implementation

| Old Laravel (website) | Node API | Website page |
| --- | --- | --- |
| `FrontendController@index` (sliders, categories, product rails) | `GET /api/web/home`, `GET /api/web/menu` | `/` |
| `@allproduct` (`/products/{type}`) | `GET /api/web/products/{type}` (+ `?q=` search, `?sort=`) | `/products/{type}`, `/products` |
| `@allcategory` (`/category/{type}`) | `GET /api/web/category/{slug}` | `/category/{type}` |
| `@showproduct` (+ colour/attribute variants) | `GET /api/web/product/{variantId}` | `/product/show/{id}[/{staff}]` |
| Search suggestions / search | `GET /api/web/search/suggest?q=` | header search |
| `@other_details`, policy pages | `GET /api/web/pages` | `/about-us`, `/privacypolicy`, … |
| `@videos` | `GET /api/web/videos` | `/videos` |
| `UserLoginController@loginpost / verifypost` (OTP) | `POST /api/web/auth/send-otp`, `POST /api/web/auth/verify-otp` → JWT | `/user/login` |
| `SearchController` add/remove cart & wishlist | `GET/POST/PATCH/DELETE /api/web/cart`, `/api/web/wishlist` | `/cart`, `/wishlist`, product buttons |
| `UserController` address store/update/remove | `GET/POST/PUT/DELETE /api/web/addresses` | checkout, dashboard |
| Checkout pages, `checkbox_data` (Partial / Full), `cod`, `wallet` | `POST /api/web/checkout/quote`, `POST /api/web/checkout/order` | `/product/checkout`, `/product/Directcheckout/{id}` |
| `RazorpayPaymentController@productOrder` | `POST /api/web/checkout/confirm` | Razorpay popup |
| `OrderController::orderSubmit` / `directorderSubmit` | `services/web/checkout.service.js` | |
| `CoupanController::coupanCheck`, `userCoupan` (reward), `scratchcoupan` | quote/order + `POST /api/web/account/coupons/{id}/scratch` | checkout, success page, dashboard |
| `@productordersuccess` | `GET /api/web/orders/summary/{id}` | `/product/order/success/{id}` |
| `UserController@index / order / vieworder / cancelorder` | `GET /api/web/account`, `/account/orders`, `/account/orders/{id}`, `POST …/cancel` | `/user/dashboard` |
| Wallet withdrawal (`walletrequestsend`) | `POST /api/web/account/withdrawals` | dashboard → Wallet |
| `@memberstore` (MLM member with photo) | `POST /api/web/account/members` (multipart) | `/user/createmember` |
| `@userdeleteupdate` | `DELETE /api/web/account` | `/userdeleteview` |
| Staff referral (`/product/show/{id}/{staff}` + `staffsession`) | `staff_id` sent with buy-now orders (cookie, 24 h) | |

Every order is written exactly like the old site: same `orders` / `order_details` columns, `websitestatus = 1`,
order number, invoice number, address JSON keys (`billing_name …`, `shipping_name …`), tax, stock and
`total_stock` updates, `product_status` / `variant_status` set to 0 at zero stock, cart cleanup, coupon use,
reward coupon, referral payout and `activate`. The admin panel sees them the same way.

## Verified (local copy of `humanrights.sql`)

OTP login (wrong OTP, reuse blocked, new number creates a user), cart add/quantity/remove, wishlist,
address create/update + ownership check, quote (subtotal, shipping, advance), COD cart order, buy-now order
with staff id, wallet "amount low", order list/detail/cancel (once only, other users' orders hidden),
dashboard, withdrawal limit, profile. Online payment was tested end to end against a local fake Razorpay
(order creation, bad signature rejected, unpaid rejected, paid → order with partial/remaining amounts,
repeat confirm returns the same order, another account cannot claim the payment).

## Intentional differences from the old website

| Old behaviour | Now | Why |
| --- | --- | --- |
| Website **COD and wallet orders failed** on PHP 8.1 (`orderSubmit` called with a missing argument / undefined `$totalamountwallet`) | Work | Broken checkout |
| Razorpay payment was only fetched, **no signature check**; a used payment id could be replayed | Signature + amount + owner verified; one order per Razorpay order | Payment fraud |
| `/user/change/password?email=&password=` changed **any** account's password without login | Not ported (login is OTP only) | Account takeover |
| `/userdeleteupdate` deleted the account of **any email** if any phone matched | Only the signed-in user can delete their own account (soft delete) | Account deletion abuse |
| OTPs never expired | Expire after 10 minutes, 5 sends / 15 min per number and IP | OTP brute force |
| `orders.razorpay_order_id` stored the previous order's number | Stores the real Razorpay order id (empty for COD) | Payment reconciliation |
| Cart order `remaining_amount` excluded shipping | Includes shipping (what the courier must collect) | Correct COD amount |
| Wallet payment saved `payment_status = 0` | `1` (paid) | Wallet orders are paid |
| Buy now always used the product's first variant | Uses the option chosen on the product page | Correct item |
| `staffsession` was one global row (the next order of *any* customer got the credit) | Staff id travels with the visitor (cookie) | Correct commission |
| Location popup (nearby vendors by pincode) | Not ported | Optional filter; rarely set |

### To confirm with the business

**Referral payout** (`OrderController::orderSubmit`) is ported unchanged: when a buyer's lifetime orders (or
this order) reach ₹10,000, the referrer's `wallet_amt` is **set** to 10% of the buyer's lifetime total **plus
the buyer's own wallet** (it is not added to the referrer's balance). This looks like a bug; tell us the
intended rule and it is a one-function change (`referralBonus` in `checkout.service.js`).
