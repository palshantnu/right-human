# Mobile app: old vs new — comparison report (3 Dec 2026)

- **Old app:** `righthumanapp/`, the version live on the Play Store (v16).
- **New app:** `mobile/` in this repo (React Native 0.88, v2.0.0 / versionCode 17). Same package name
  `com.righthumanapp`, so it installs as an update.

Every screen, menu item and feature of the old app was checked against the new one.

**Summary:**
- Everything for shopping, ordering, login, support, push notifications and product links is in the new app.
- The MLM / referral / wallet part is left out on purpose (owner decision).
- **8 smaller things from the old app are not in the new app yet** (section 3).

---

## 1. Done — the old app's features in the new app

### Screens

| Old app screen | New app | Notes |
| --- | --- | --- |
| Splash (loads home data) | Home loading state | Same `index` API |
| Home (banner slider, categories, flash deal, new arrival, featured, best product, all products) | Home | Banners, "Shop by business", Today's deals, New arrivals, Featured, Best sellers. Flash-deal timer and "All Products" list: see section 3 |
| Category (`Allcategory/Machine`) | Shop tab | Same API |
| Products of a category (`Allproduct/{slug}`) | Section screen | Same API |
| New Product / Today Deal / Featured / Best Product lists | List screen (`/list/new`, `today`, `featured`, `best`) | Same `viewall*` APIs |
| Search | Search | Same `productSearch` API; also shows popular searches |
| Product view | Product | See the product details table below |
| My Cart (+ / − qty, remove) | Cart | Same APIs |
| My Wishlist | Wishlist | Same APIs; add / remove also from product cards |
| Buy (cart checkout) | Checkout | Address, price details, pay online / pay advance + rest on delivery |
| Direct Buy Now | Checkout (direct mode) | Same `buy-now`, `buynow_caseondelivery`, `buynow_online` |
| My Orders (status, invoice no., amounts, cancel, track, download PDF) | Orders tab | Status tracker, invoice no., paid / due amounts, cancel, track, brochure PDF, help |
| Show Tracking Details (track link in a WebView) | Track opens inside the app (Web screen) | Same as before |
| Login (mobile) + OTP | Login (mobile → OTP, resend, change number) | Same `loginpostotp`, `verifyotppost` |
| Profile (name, email) | Profile | Same `userprofile`, `update` |
| Support Tickets | Help & support | Same `ticketsupport` |
| Contact Us, About Us, FAQs, Privacy, Return, Terms | Contact, Page screens, FAQs | Same content APIs |
| Shorts tab | Videos tab | See section 3 (video source) |
| More (Settings) menu | Account tab | Every item is there: Profile, Category, Orders, Cart, Wishlist, New / Featured / Best, Support, Contact, About, FAQs, Terms, Privacy, Return policy, Login / Logout |
| Drawer "Customer Service" (phone call) | Customer service screen | Call + WhatsApp |
| Bottom bar: Home, Cart, Orders, Shorts, More | Bottom bar: Home, Shop, Videos, Orders, Account | Cart is in the header, as on most shopping apps |

### Product details

| Old app | New app |
| --- | --- |
| Image slider | Image slider |
| Price, MRP, discount | Price, MRP, % off, "Inclusive of all taxes" |
| Advance (COD) amount | "Book now with just ₹X advance" box + "Book at ₹X" button |
| Coupons ("Available offers") | "Offers for you" (coupons from the API) |
| Specifications / description tabs | Description / Specifications tabs |
| Similar products | "You may also like" |
| Wishlist heart | Wishlist heart |
| Add to cart / Buy now (staff id passed on) | Same, `staff_id` from shared links |
| Share | Share (link) — see section 3 for the product image |
| WhatsApp button with the product link | "Have a question" button + floating WhatsApp icon, both send the product link |
| Product video | "Know it all – watch now" — see section 3 |

### Behind the screens

| Old app | New app |
| --- | --- |
| Same API paths and request bodies | Same — every call checked; see `api/docs/LEGACY-API.md` |
| Firebase push: FCM token as `device_token`, `all_users` topic, tap opens `product_link` | Same (Android) — `mobile/src/lib/push.ts` |
| Product links `https://righthuman.in/product/show/{id}/{staff}` open the app | Same (Android App Links; website serves `assetlinks.json`) |
| WhatsApp number from `whatsapp_credentials` | Same |
| Session kept in AsyncStorage | Same |
| Razorpay payment | Razorpay Checkout — see section 4 |

### New in the new app (not in the old one)

- Customer-service screen (call + WhatsApp + reason).
- "How it works", "Why Right Human" and FAQs on Home.
- Product options (variants), trust badges, popular searches.
- Order success screen.
- Videos tab with a product card under each video.
- Brand colours from the logo (same as the website).

---

## 2. Left out on purpose (owner decision: no MLM / referral)

| Old app | Old API (still on the server for the old app) |
| --- | --- |
| Register as MLM member | `mlmstore` |
| Dashboard (member counts) | `mlmlist/{id}` |
| Member list / Add member | `mlmlist/{id}`, `mlmstore` |
| Wallet withdrawal request | `walletrequestsend` |
| Withdrawal list | `walletlist` |
| Pay with wallet at checkout | `checkoutcartwallet` |

---

## 3. Missing — in the old app but not in the new app yet

| # | Old app feature | New app now | Size of the work |
| --- | --- | --- | --- |
| 1 | **Floating WhatsApp button** on Cart, My Orders, Wishlist, Category, New / Featured / Best / Today lists and both checkout screens (message "Hi Right Human") | Only on Home, Product, Account, Customer service, Contact, Order success | Small: add the existing `WhatsAppFab` to those screens |
| 2 | **Product video plays inside the app** (YouTube player in the image slider, starts automatically) | Thumbnail opens YouTube outside the app | Medium: in-app YouTube player (the Videos tab already plays videos in-app) |
| 3 | **Share with product image** (link + main product photo) | Shares name, price and link only (WhatsApp still shows a link preview) | Small–medium: needs a share library that attaches images |
| 4 | **PDF (formula book) downloads to the phone** (Downloads folder + download notification) | "Brochure" opens the PDF in the browser | Small–medium: Android DownloadManager |
| 5 | **Pincode fills city and state** (postalpincode.in) and **state → city dropdown** (countrystatecity.in, API key was inside the old app) | State from a built-in list, city typed by hand | Small for the pincode auto-fill (free API, no key) |
| 6 | **Flash-deal countdown** on Home (Days / Hrs / Min / Sec to midnight, links to Today Deal) | "Today's deals" rail without a timer | Small (the old timer was fake: it always counted down to midnight) |
| 7 | **"All Products" list at the end of Home** (loads more while scrolling) | Not on Home; all products are under Shop / lists | Small |
| 8 | **Shorts: the 6 fixed videos** (`public/videos/videohuman1.mp4` …) | Videos tab shows admin → **Gallery** videos (`galleryshow`) | No code needed: add those videos in admin → Gallery if they should still show |

Old-app items that are **not** missing (checked):
- Screens that were never reachable: Notification, Offer, PlaceOrder, PaymentGateway, CheckOut, Address, Welcome, Phone, Useradd, ForgotPassword, ThankYou.
- Drawer items that were commented out: Search Jobs, My Wallet, Feedback, Payment History, Dark theme.
- The old Register link on the login screen (commented out).
- The old "Monitoring Report / Details Report / Project Documents" boxes on Support Tickets: they were never sent to the server.

---

## 4. Different on purpose (works, but not the same as before)

| Topic | Old app | New app | What to do |
| --- | --- | --- | --- |
| Razorpay | The app created the Razorpay order with the **live secret built into the app** | The app opens Razorpay Checkout with the public key only and sends the payment id as `razorpay_order_id` | Turn on **auto-capture** in the Razorpay dashboard; **rotate the old secret** (it is inside the old APK) |
| Navigation | Side drawer + bottom bar | Bottom tabs + Account tab | — |
| City / state lists | Third-party API with a key inside the app | Built-in list, no key | — |

---

## 5. Not done for either app / still to test

| Item | Status |
| --- | --- |
| iOS push notifications and links that open the app | Not set up (the old app had them on Android only). Needs Apple Team ID, APNs key and `GoogleService-Info.plist` |
| Real-phone test of push, product links, Razorpay, OTP | Not done yet. So far: Android debug build OK, screens checked on an emulator against the live API |
| Release build signed with the old Play Store upload key | Owner (keystore needed); product links open the app only with that signature |
| Play Store update | After the real-phone test |

---

## 6. Where to look

- New app code and setup: `mobile/README.md`
- API used by both apps: `api/docs/LEGACY-API.md`
- Overall project report: `docs/WORK-REPORT.md`
