# Right Human — old vs new: full comparison (14 Dec 2026)

This report compares every part of the old system with the new one:

| Part | Old | New |
| --- | --- | --- |
| Mobile app | `righthumanapp/` (React Native, Play Store v16) | `mobile/` (React Native 0.88, v2.0.0) |
| Website | Laravel Blade, `right human old/` | Next.js, `web/` |
| Admin panel | Laravel Blade (`{name}/...` routes), `right human old/` | React, `admin/` |
| API | Laravel `routes/api.php` | Node.js, `api/` |

Both systems use **the same MySQL database**. The new system only **adds** tables (6 migrations); no old table is changed.

How it was checked: every screen of the old app, every route in the old `routes/web.php` (394) and
`routes/api.php` (77), and every item of the old admin sidebar were matched against the new code.

**Status labels:** ✅ done · 🟡 done, but works differently · ❌ missing (still to do) · ⛔ left out on purpose (owner decision)

---

## Summary

| Part | Result |
| --- | --- |
| **API for the mobile app** | ✅ All **77 of 77** old endpoints exist with the same paths and responses. The live old app keeps working. |
| **Website** | ✅ Every old public page exists or redirects. ❌ A few old internal URLs have no redirect (section 2.3). |
| **Admin panel** | ✅ Every item of the old sidebar exists. ⛔ Modules that were hidden in the old panel were not ported (section 3.2). |
| **Mobile app** | ✅ All shopping, order, login, support and push features. ❌ **6 smaller old-app features are still missing** (section 1.2). ❌ Blog, reviews, guides and the business quiz are on the new website but not in the app (section 1.4). |
| **Go-live** | ❌ Not done. righthuman.in still runs the old Laravel site; the new system is on staging (`*.righthumanproduct.com`). |

### Top things left to do

1. **Commit and deploy** the latest work: 25 files are changed but not committed (new app design, AI page context, AI topic limit, chat keyboard fix).
2. **Test on a real phone:** push notifications, product links, Razorpay, OTP, and the new app design.
3. **Go-live:** point righthuman.in to the new system. Until then the new app logs in on the old server, so the app's AI "My orders" and partner referral tracking cannot work in the app.
4. **Add the 6 missing app features** (section 1.2) and decide on blog, reviews and the quiz in the app (section 1.4).
5. **Security:** rotate the Razorpay live secret that is inside the old APK. Also rotate the keys that were pasted in chat: OpenAI, FAST2SMS, JWT secret and DB password.

---

## 1. Mobile app (old `righthumanapp/` vs new `mobile/`)

### 1.1 Done ✅

| Old app | New app | |
| --- | --- | --- |
| Splash → Home: banner slider, categories, flash deal, new arrivals, featured, best products | Home: business tiles, banners, quick tiles, **Deal of the day with countdown**, best-seller block, new arrivals, featured | ✅ |
| Category (`Allcategory/Machine`) and Sub-category products (`Allproduct/{slug}`) | Categories tab (left list + business grid), Section screen | ✅ |
| New / Today deal / Featured / Popular lists | List screen | ✅ |
| Search (`productSearch`) | Search + popular searches + AI picks | ✅ |
| Product view: slider, price/MRP/discount, advance, coupons, specs/description, similar, wishlist, share, WhatsApp, video | Product: gallery with thumbnails and pinch zoom, price block, advance box, offers, services, tabs, similar, wishlist, share, WhatsApp | ✅ (video and share: see 1.2) |
| My Cart (+/−, remove) | Cart (new layout, price details, savings) | ✅ |
| My Wishlist | Wishlist | ✅ |
| Buy (cart) and Direct Buy Now: COD-advance and online | Checkout (cart and direct mode) | 🟡 Razorpay works differently (1.3) |
| My Orders: status, invoice no., amounts, cancel, track, PDF | My orders (now inside Account): status tracker, amounts, cancel, track, brochure | ✅ (PDF download: see 1.2) |
| Tracking details WebView | Opens inside the app | ✅ |
| Login (mobile + OTP) | Login (new design, 6 OTP boxes, resend timer) | ✅ |
| Profile, Support tickets, Contact, About, FAQs, Privacy, Return, Terms | Same screens | ✅ |
| Shorts tab | Videos tab | 🟡 different video source (1.2 #6) |
| Drawer "Customer service" (call) | Customer service screen (call + WhatsApp) | ✅ |
| Firebase push (`device_token`, `all_users`, opens `product_link`) | Same (Android) | ✅ |
| Product links `righthuman.in/product/show/{id}/{staff}` open the app | Same (Android App Links) | ✅ |
| Bottom bar: Home, Cart, Orders, Shorts, More | Bottom bar: **Home, Categories, Videos, Account, Cart** (Orders inside Account) | 🟡 new layout |

### 1.2 Missing ❌ — in the old app, not in the new app yet

> **Update:** Plain cash on delivery (nothing paid online) is removed from the new app and web; the web API refuses `cod` unless `CHECKOUT_COD_ENABLED=true`. **Part payment stays**, as on the old site and app: pay the product's advance online, rest on delivery (web `partial`, app "advance"), or pay the full amount online. The old app's legacy endpoints are unchanged.

| # | Old app feature | New app now | Work |
| --- | --- | --- | --- |
| 1 | Floating WhatsApp button on Cart, Orders, Wishlist, Category, lists and checkout | ✅ Done: on Home, Product, Categories, Account, Cart, Checkout, Orders, Wishlist, lists and sections | — |
| 2 | Product video **plays inside the app** | ✅ Done: plays inside the product page (YouTube embed or uploaded file) | — |
| 3 | Share **with the product photo** | ✅ Done: app (`react-native-share`) and web (Web Share API) share the photo with the link | — |
| 4 | Formula-book **PDF downloads to the phone** | ✅ Done: app saves to Downloads (Android) / Files (iOS) with `react-native-blob-util`; web has "Download PDF" in My orders (`GET /api/web/account/orders/:id/pdf`) | — |
| 5 | **Pincode fills city and state** | ✅ Done in app and web (`GET /api/web/pincode/:pin`, India Post data) | — |
| 6 | "All Products" list at the end of Home | ✅ Done in app and web (loads more on scroll) | — |
| — | Shorts showed 6 fixed videos from `public/videos/` | Videos tab shows admin → Gallery videos | No code: add the videos in admin → Gallery |

Done since the 3 Dec report: **flash-deal countdown** (now "Deal of the day" on Home).

### 1.3 Works differently 🟡

| Topic | Old app | New app |
| --- | --- | --- |
| Razorpay | Created the order with the **live secret inside the app** | Opens Razorpay with the public key only. **Turn on auto-capture** in Razorpay and **rotate the old secret.** |
| City list | Third-party API with a key inside the app | Built-in list, no key |
| Navigation | Side drawer + bottom bar | Bottom tabs; header with search and **Ask AI** |

### 1.4 New website features that the new app does not have yet ❌

| Feature | Website | App |
| --- | --- | --- |
| Blog | ✅ `/blog` | ❌ |
| Business guides | ✅ `/business-guides` | ❌ |
| Ratings & reviews (see + write) | ✅ on product pages | ❌ |
| "Find your business" quiz | ✅ `/find-your-business` | ❌ (Home mentions it; the AI Business Consultant does a similar job) |

### 1.5 Left out on purpose ⛔

MLM register / dashboard / members, wallet, withdrawals, pay with wallet. The API endpoints stay on the server
so the old app does not break.
Old screens that could never be opened are not counted: Notification, Offer, PlaceOrder, PaymentGateway, CheckOut,
Address, Welcome, Phone, Useradd, ForgotPassword, ThankYou, Register.

### 1.6 New in the new app ➕

- Marketplace design: coloured header with search and Ask AI, category rail, deal countdown, new product cards, sticky Add to cart / Buy now bar, cart price details.
- **Right Human AI** chat: Business idea, Find a product, My orders. Ask AI on a product page answers about **that product**; the customer can remove it.
- 10 languages, 1-minute login window, partner invite form and Refer & Earn (partners only).
- Order success screen, customer-service screen, product options (variants), photo zoom, AI picks in search.
- The keyboard no longer covers the text box in AI chat, login and the partner form.

### 1.7 Not done / to test

- iOS: push notifications and links that open the app are not set up (the old app had them on Android only).
- Real-phone test of push, product links, Razorpay, OTP and the new design: **not done**. The emulator on this Mac is too slow to run the app.
- Release build signed with the old Play Store upload key (owner has the keystore), then the Play Store update.
- The app still calls the old server `righthuman.in/api` for login and shop. Only AI, referral and translation calls go to the new API. At go-live set `NEW_API` in `mobile/src/lib/config.ts`.

---

### 1.8 App update popup, and moving old-app users to the new app

The old app had **no** update popup (no version check in the app or in `routes/api.php`).

**New app:** on start, and each time it comes back to the foreground, it calls `GET /api/app/version?platform=&version=`. Versions are set in **admin → App Update** (table `app_settings`, migration 007); anything left empty there falls back to `api/.env`:
- `APP_ANDROID_LATEST_VERSION` / `APP_IOS_LATEST_VERSION`: older builds see "Update available" (Later hides it for a day).
- `APP_ANDROID_MIN_VERSION` / `APP_IOS_MIN_VERSION`: older builds see "Update required" (cannot be closed).
- Empty values mean no popup. Raise them only after the new build is live in the store.

**Old app users (Android, `com.righthumanapp`, versionCode 16):** the new app uses the same package name and signing key slot with versionCode 17, so it ships as a normal Play Store update.
1. **Play Store:** publish the new app as an update. Phones with auto-update get it on their own; others see "Update" on the store page.
2. **Push notification:** the old app subscribes to the FCM topic `all_users`. Send "New Right Human app – update from Play Store" to that topic (tapping it opens the old app, not the store, so the text must say "update from Play Store").
3. **Force (last step):** admin → App Update → "Force OLD app users to update" → Turn on (or `LEGACY_FORCE_UPDATE=true`). The old app then gets `{ status: false, message }` from **login** (`verifyotppost`) and **add to cart** (`addtocart`) and shows the message in its own toast ("Please update the app from the Play Store"). The new app sends `X-App-Version` and is never blocked. Order and payment endpoints are never blocked, because the old app calls them after Razorpay has taken the money.
   - Works only once `righthuman.in/api` points to the new API (the old app calls `https://righthuman.in/api`; today that is still Laravel).
   - Turn it on only after the new app is live on the Play Store, or old users will be stuck.
   - The old app's iOS project still has the template bundle id, so it was most likely never on the App Store; nothing to migrate there.

## 2. Website (old Laravel vs new `web/`)

### 2.1 Pages ✅

| Old URL | New |
| --- | --- |
| `/` | ✅ Home |
| `/category/{type}`, `/products/{type}` | ✅ same URLs |
| `/product/show/{id}/{staff?}` | ✅ same URL (staff id kept) |
| `/product/show/color/...`, `/product/show/attribute/...` | ✅ 301 to `/product/show/{id}` |
| `/cart`, `/wishlist` | ✅ |
| `/product/checkout`, `/product/Directcheckout/{id}` | ✅ (coupon codes work) |
| `/product/order/success/{id}` | ✅ |
| `/user/login`, `/user/dashboard`, `/user/createmember` | ✅ |
| `/videos`, `/userdeleteview` | ✅ |
| `/privacypolicy`, `/refundpolicy`, `/shippingpolicy`, `/cancellationpolicy`, `/termsconditionss` | ✅ |
| `/{pages}` (About, Contact, FAQs, other content pages) | ✅ |
| `/user/register`, `/user/verify`, `/user/order`, `/product/payment`, `/product/Directpayment`, `/login`, `/dashboard` and others | ✅ 301 redirects |

### 2.2 New on the website ➕

Blog, Business guides, "Find your business" quiz, ratings & reviews, sorting on product lists, 10 languages,
Right Human AI (chat, AI search, product-page context), partner program (`/partner/join/{code}`, `/r/{code}`),
new login, 1-minute login window, new design.

### 2.3 Old URLs with no page or redirect ❌ (small)

These were mostly back-end or AJAX URLs, so few people would have them saved. A visit would show "page not found".

| Old URL | Suggestion |
| --- | --- |
| `/user/logout`, `/user/change/password`, `/user/login/success`, `/user/register/success`, `/user/order/view`, `/user/order/cancel` | Redirect to `/user/dashboard` |
| `/razorpay-payment` | Redirect to `/cart` |
| `/download-pdf` | Not used anywhere in the old pages: no action |
| `/user/order/return` | Was broken in the old site (no code behind it): no action |
| `/user/coupan/code`, `/offer/bonus/coupans/scratch` | Coupons now work inside checkout and the dashboard: no action |

### 2.4 Left out on purpose ⛔

MLM (`/mlm/*`), wallet and withdrawals, lottery (`/sbb-lottery/*`, `/lottery/*`), vendor registration (`/vendor/*`),
survey pages (`/survey*`, `/customer_feedback/{id}`). Their **app API** endpoints still exist (section 4).

---

## 3. Admin panel (old Laravel vs new `admin/`)

### 3.1 Old sidebar → new admin ✅ (all items)

| Old sidebar item | New |
| --- | --- |
| Dashboard | ✅ with charts, staff sales, CSV export |
| Website Content, Manage Whatsapp, Customer Care, Manage Numbers, FAQs, Website Slider | ✅ |
| Section → product categories | ✅ |
| Employee, Customers, Gallery, Payment Gateway, Notification | ✅ |
| Product (add, edit, variants, images, specifications) | ✅ |
| All Orders, Online Staff Order, Offline Staff Order, order details, invoice | ✅ |
| Ticket | ✅ |
| Excel Commission, Commission Bank Statement | ✅ (+ staff commission page) |
| POS Sale, POS List, Add Bank, Stock Add, Stock Alert List | ✅ |
| Role Permission (same permission rules) | ✅ |
| Deeplinking (staff links) | ✅ |
| Cancel Orders | ✅ |
| Profile / change password, Logout | ✅ (change password only; the old Profile page had no other use) |

### 3.2 Not ported ⛔ (hidden in the old panel, owner decision)

MLM, wallet and withdrawals, lottery, vendors, location (country / state / city / area with Excel import-export),
**coupons**, bonuses, website banners, category slider, subscription plans, **delivery pincodes**, return-policy editor, shipping, packages.

> ⚠️ **Coupons:** product pages and checkout still use the coupons already in the database, but there is no
> admin screen to add or change them. Decide whether a Coupons page is needed.

### 3.3 New in the admin ➕

Blog, Ratings & Reviews (approve / hide), **Referral Program** (invites, approvals, commission, payouts),
**AI Assistant** (usage and cost, conversations, Knowledge Center, on/off switches, limits), notification bell,
staff activity log, photo upload in the text editor.

---

## 4. API (old `routes/api.php` vs new `api/`)

### 4.1 Mobile-app API ✅

All **77 of 77** old endpoints exist in `api/src/routes/legacy.routes.js` with the same paths, request fields and JSON
responses (27 public ones were compared field by field with live righthuman.in). This includes the MLM, wallet and
survey endpoints, so the old app does not break. Old endpoints that were already broken (`registration`,
`cartproductbuy`, `fetchcountry`: the code behind them did not exist) return the same error as before.

Only **optional** new fields were added. Without them the response is the same:
- `verifyotppost`: optional `ref_code` (partner referral) and `want_token: 1` (new app only; adds `token`).

### 4.2 New API ➕

| Group | Endpoints | For |
| --- | --- | --- |
| `/api/web/*` | 46 | New website: catalog, cart, checkout, account, reviews, blog, referral, translation |
| `/api/admin/*` | 95 | New admin panel |
| `/api/ai/*` | 6 | AI chat (streaming), AI search, feedback, history, status |
| `/api/*` auth | 3 | Login tokens |

New tables (additive only, 6 migrations): blogs, reviews and activity log; referral program (3 migrations); translations; AI (7 tables).

---

## 5. Go-live checklist

| # | Item | Status |
| --- | --- | --- |
| 1 | Commit and push the 25 changed files, then `deploy/deploy.sh` on staging | ❌ |
| 2 | Staging `api/.env`: `FAST2SMS_API_KEY`, Firebase credentials file, `GOOGLE_TRANSLATE_API_KEY`, OpenAI keys and real `AI_PRICE_*` | Partly (AI is on) — confirm the rest |
| 3 | nginx `/api/ai/chat` block copied and nginx reloaded | Confirm |
| 4 | Admin → AI Assistant → Knowledge Center: import and approve articles | ❌ |
| 5 | Real-phone test: OTP, push, product links, Razorpay, new design | ❌ |
| 6 | Razorpay: auto-capture on; rotate the old secret | ❌ |
| 7 | Rotate keys pasted in chat (OpenAI, FAST2SMS, JWT, DB password) | ❌ |
| 8 | Point righthuman.in to the new system (keep the old `public/` image folders) | ❌ |
| 9 | App: set `NEW_API` to righthuman.in, signed release build, Play Store update | ❌ |
| 10 | iOS push and app links (Apple Team ID, APNs key, `GoogleService-Info.plist`) | ❌ (optional) |

## 6. Where to look

- App setup: `mobile/README.md` · Old-app details: `docs/APP-COMPARISON.md` (3 Dec)
- App API: `api/docs/LEGACY-API.md` · Admin API: `api/docs/ADMIN-API.md`
- AI: `docs/AI-FEATURES.md` · Server and pending setup: `docs/HANDOFF.md`
