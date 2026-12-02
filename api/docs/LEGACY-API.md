# Old Laravel API on Node (Phase 1)

The live mobile app (`righthumanapp`) calls `https://righthuman.in/api/...`. Every route from the old
`routes/api.php` is ported to Node with the **same path, method, request fields and response body**.

- Routes: `src/routes/legacy.routes.js` (one line per old route, same order as `api.php`)
- Controllers: `src/controllers/legacy/*` (each function names the PHP method it ports)
- Services: `src/services/legacy/*` · helpers: `src/utils/legacy/*` · validator: `src/validators/legacy/*`
- New features never go in these files. New endpoints live under `/api/auth/*` and `/api/admin/*`.

## How compatibility is kept

| Laravel behaviour | Node equivalent |
| --- | --- |
| `$request->x` = query + JSON/form body; strings trimmed, `""` → `null` | `middlewares/legacyInput.js` (also accepts `Content-Type: application/json;`, which the app sends) |
| Eloquent vs `DB::table` output | Eloquent results get ISO dates (`…000000Z`), `$hidden`, `$appends`, soft-delete filters; `DB::table` rows are returned raw (`utils/legacy/eloquent.js`) |
| PHP 8.1 + mysqlnd types | ints as numbers, DECIMAL and `SUM()` as strings, dates as strings (`config/legacyDb.js`) |
| PHP `round`, loose `==`, `str_pad`, `sprintf('%04d')`, overflow | `utils/legacy/php.js`, `services/legacy/order.service.js`; the invoice formatting was checked against real PHP 8 |
| `strict => false` (non-strict SQL mode) | `SET SESSION sql_mode='NO_ENGINE_SUBSTITUTION'` on every connection |
| `$request->validate()` / `Validator::make` | Laravel 8 messages, `422 {message, errors}` or `{error}` (`validators/legacy/laravelValidator.js`) |
| PHP errors / missing methods → 500, `findOrFail` → 404 | `{ "message": "Server Error" }` / `{ "message": "No query results for model [...] id" }` |
| `throttle:api` 60/min/IP | `LEGACY_RATE_LIMIT_PER_MINUTE=60` |
| `/public/...` images, videos, PDFs | served from `LEGACY_PUBLIC_PATH` (old Laravel `public/` folder) |

## Verification (30 Nov 2026)

1. **Against the live Laravel API (read-only, no user data)**: responses were compared field by field.
   **Identical**: `index`, `showproductasvariant`, `Allcategory`, `Allproduct`, `categorywise`, `categoryProduct`,
   `productSearch`, `viewallnewArrival`, `viewalltodaydealProduct`, `viewallbestProduct`,
   `viewallfeatureProduct`, `galleryshow` (random order), `about`, `contact`, `faqs`, `privacy_policy`,
   `return_policy`, `term_conditions`, `other-details`, `whatsapp_credentials`, `customer_care_number`,
   `url`, `logout`, `lastorderget`, `cartData`, `wishlistData`, `fetchaddress`.
   `productdetails`: identical except `discount`, which MySQL 9 rounds differently from MariaDB (see Deploy).
2. **Write endpoints on a local copy of `humanrights.sql`** (never against production): login, OTP flows,
   cart, wishlist, address, buy-now, COD/online/wallet checkout, cancel order, coupon, tickets, wallet
   requests, MLM, surveys, Sanctum `/api/user`. Responses and the rows written were checked.

## Intentional differences from the Laravel server

| Endpoint | Laravel today | Node | Why |
| --- | --- | --- | --- |
| `checkoutcart`, `checkoutcartonline` | **Broken**: `orderSubmitapp` (OrderController.php line 1110) uses `$orders` / `$order_details` that are never defined → 500 | Ports the last working version (commented out at line 954) | Cart checkout must work |
| `checkoutcartwallet` | Always 500 on PHP 8.1 (calls `orderSubmitapp` with a missing argument) | Works | Same |
| cart checkout with an unknown state | 500 | Order goes through with IGST, same rule the developers already applied to buy-now | Consistency |
| `sendautonotificationsend` | Image URL wrapped in `url()` twice (broken image) | Built once | Notification image loads |
| `userprofile`, `mlmlist`, `verifyotppost` user rows | Include `password` hash and **plaintext `password_show`** | Removed (`LEGACY_HIDE_SENSITIVE_USER_FIELDS=true`) | Credential leak |
| `buy-now` `payment_gateway` | Includes `gateway_secret_key` (Razorpay secret) | Removed (`LEGACY_HIDE_GATEWAY_SECRET=true`); `gateway_key` stays | Secret key leak |
| Validation failures | 302 redirect to an HTML page (app requests are not "JSON" to Laravel) | `422` JSON `{message, errors}` | The app cannot use a redirect |
| 404 / 500 | HTML error page | JSON `{message}` | Same status codes; body is JSON |
| fast2sms key, Firebase credentials | Hardcoded / in the repo | `.env` (`FAST2SMS_API_KEY`, `FIREBASE_CREDENTIALS_PATH`) | No secrets in code |

Kept exactly as before (they fail on the live server too): `registration`, `cartproductbuy`, `fetchcountry`
(methods do not exist), `check-mobile` / `verify-mobile` (the `otp` table has no `user_id`/`user_name`
columns), the survey endpoints except `customer_feedback` (tables missing), and `singleproduct` while there
are no active coupons.

## Security issues found in the old system (fix soon)

1. **Plaintext passwords**: `users.password_show` stores every user's password in plain text. Hidden from API
   responses now, but the column should be emptied and dropped.
2. **Razorpay secret key exposed** by `buy-now`. **Rotate the key in the Razorpay dashboard.** Node no
   longer returns it.
3. **fast2sms API key** was hardcoded in `AppController.php` (and is in the old project folder). Rotate it and
   put the new one in `api/.env`.
4. **OTP returned in API responses** (`loginpostotp`, `send-otp`, `check-mobile`): anyone can log in as any
   phone number. Kept for the current app; set `LEGACY_RETURN_OTP_IN_RESPONSE=false` once an app update stops
   reading `otp` from the response.
5. **No authentication on user endpoints**: cart, orders, wallet, profile, address and MLM endpoints trust
   any `user_id`. Kept for compatibility; plan an app update that sends a token, then enforce it.

## Deploy notes

- `DB_TIMEZONE=-07:00`: the old GoDaddy MySQL session runs at -07:00 and all existing TIMESTAMPs were written
  that way. A different value shifts every date in responses by hours.
- Use **MariaDB 10.11** (what production runs) when moving the database, so decimal maths in SQL
  (e.g. `productdetails.discount`) matches exactly.
- `LEGACY_PUBLIC_PATH`: copy the old Laravel `public/` folder (images, product images, videos, PDFs) to the
  server and point this at it. nginx sends `/public/` on the website domain to the API.
- `FIREBASE_CREDENTIALS_PATH`: path to the Firebase service-account JSON (from the old
  `storage/app/firebase/`), stored outside the repo.
- Keep `LEGACY_APP_URL=https://righthuman.in`: links in notifications use it.

## Endpoints used by the live mobile app (checked 1 Dec 2026)

Source: `righthumanapp/src` (base URL `https://righthuman.in/api`). **Never rename, remove or change these** — the
installed app calls them, and the next app version will reuse them.

| Method | Path | Notes |
| --- | --- | --- |
| GET | `index?user_id=` | home |
| GET | `productdetails?variant_id=&user_id=` | product page |
| GET | `productSearch/{text}/{user_id}` | search |
| GET | `Allcategory/Machine`, `Allproduct/{section_slug}` | categories / products |
| GET | `viewallbestProduct/{uid}`, `viewallfeatureProduct/{uid}`, `viewalltodaydealProduct/{uid}`, `viewallnewArrival/{uid}` | listings |
| GET | `cartData/{uid}`, `wishlistData/{uid}`, `fetchaddress/{uid}`, `orderdata/{uid}`, `cancelorder/{order_id}`, `lastorderget` | user data |
| GET | `mlmlist/{uid}` | member list screen |
| GET | `whatsapp_credentials`, `customer_care_number`, `about`, `contact`, `faqs`, `privacy_policy`, `return_policy`, `term_conditions` | content |
| POST | `loginpostotp` `{phone}`, `verifyotppost` `{mobilenumber, otp, device_token}` | login (`device_token` required, as before) |
| POST | `addtocart`, `addqtytocart`, `removeqtycart`, `removefromcart`, `addtowish`, `removefromwish` | cart / wishlist |
| POST | `buy-now`, `buynow_caseondelivery`, `buynow_online`, `direct_order_cancel` | direct buy |
| POST | `checkoutcart`, `checkoutcartonline`, `checkoutcartwallet`, `cart_order_cancel` | cart checkout (app reads `massege`) |
| POST | `delivery-address`, `userprofile`, `update`, `ticketsupport` | account |
| POST | `walletlist`, `walletrequestsend`, `mlmstore` (multipart) | wallet / members |

Static files the app loads from `https://righthuman.in/public/…` (served from `LEGACY_PUBLIC_PATH`):
`images/start.png`, `images/website/*`, `images/sliders/*`, `images/sections/category/*`, `product/images/*`,
`product/images1/*`, `product/pdf/*`, `videos/videohuman1.mp4`, `videos/videohuman2.mp4`.

Check results: all 23 GET endpoints return the same JSON shape (keys + types) as live Laravel; all POST endpoints
were called on a local DB copy with the app's exact bodies and headers and return every field the app reads.
