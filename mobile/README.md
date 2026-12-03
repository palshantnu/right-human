# Right Human mobile app (`mobile/`)

New Right Human app for Android and iOS, built with **React Native CLI 0.88 (no Expo) + React Navigation + TypeScript**.
It replaces the UI of the old React Native app (`righthumanapp`) and keeps its **API calls exactly the same**:
same paths, methods and request bodies, so it works with the existing server (`api/src/routes/legacy.routes.js`)
and the existing database with no changes.

## Run

Needs the usual React Native setup (Node 22+, JDK 17, Android Studio / SDK; Xcode + CocoaPods for iOS).

```bash
cd mobile
npm install
npm start                       # Metro
npm run android                 # in a 2nd terminal, with an emulator or USB device
# iOS (macOS): bundle install && cd ios && bundle exec pod install && cd .. && npm run ios
npm run typecheck
```

The API server is set in [`src/lib/config.ts`](src/lib/config.ts) (default `https://righthuman.in`, same as the old app).

**Release (Play Store update):** the Android package is `com.righthumanapp` (same as the old app), `versionCode` 17
(old app: 16), `versionName` 2.0.0. Signing works like the old app: put `MYAPP_UPLOAD_STORE_FILE`,
`MYAPP_UPLOAD_STORE_PASSWORD`, `MYAPP_UPLOAD_KEY_ALIAS` and `MYAPP_UPLOAD_KEY_PASSWORD` for the **old upload keystore**
in `~/.gradle/gradle.properties`, then `cd android && ./gradlew bundleRelease`. Never commit the keystore or passwords.

## Screens

| Tab / screen | What it does | Old app endpoints |
| --- | --- | --- |
| Home | Banners, shop-by-business tiles, videos + customer service CTAs, deals / best / new / featured rails, trust, FAQs | `index?user_id=`, `Allcategory/Machine` |
| Shop | Section categories → businesses → products, quick lists | `Allcategory/{cat}`, `Allproduct/{slug}`, `viewall*` |
| Videos | Full-screen vertical reels of product videos (YouTube or uploaded file) with the product card | `galleryshow` |
| Account | Profile, orders, cart, wishlist, address, product lists, help, policies | see below |
| Product | Gallery, price / advance, options, offers, details, video, similar, Add to cart / Buy now | `productdetails`, `addtocart`, `addtowish`, `removefromwish` |
| Search | Live search | `productSearch/{text}/{user_id}` |
| Cart | Qty + / −, remove | `cartData/{id}`, `addqtytocart`, `removeqtycart`, `removefromcart` |
| Checkout | Address, pay advance (rest COD) / pay full online | `fetchaddress/{id}`, `delivery-address`, `buy-now`, `checkoutcart`, `checkoutcartonline`, `buynow_caseondelivery`, `buynow_online`, `cart_order_cancel`, `direct_order_cancel` |
| Orders (tab) | Status tracker, track link, cancel, brochure, help | `orderdata/{id}`, `cancelorder/{id}` |
| Login | Mobile OTP | `loginpostotp`, `verifyotppost`, `userprofile` |
| Profile | Name / email | `userprofile`, `update` |
| Support, Customer service, Contact, FAQs, Pages | Tickets, call / WhatsApp, content | `ticketsupport`, `whatsapp_credentials`, `customer_care_number`, `contact`, `faqs`, `about`, `privacy_policy`, `return_policy`, `term_conditions` |

All calls live in [`src/lib/api.ts`](src/lib/api.ts); each function names the endpoint and body it sends.

## Differences from the old app (on purpose)

- **No MLM.** Register (MLM sign-up), Dashboard, Member list, Add member, wallet withdrawals and paying from the
  wallet are left out. Login is mobile OTP only. Their API routes stay on the server for the old app.
- **No Razorpay secret in the app.** The old app created Razorpay orders from the phone with the live key
  secret built in. This app opens Razorpay Checkout with the public key only (`gateway_key` from `buy-now`,
  or `razorpayKey` in `src/lib/config.ts`) and sends the Razorpay payment id as `razorpay_order_id`, in the same field and
  endpoint as before. Turn on **auto-capture** in the Razorpay dashboard so these payments are captured.
- **No third-party state/city API key.** States come from a built-in list; city is typed.
- Brand: Right Human's own colours (same tokens as the website, `web/DESIGN.md`) and the RH icon from the old app.

## Push notifications, product links, WhatsApp (same as the old app)

- **Firebase Cloud Messaging** (Android): `@react-native-firebase/app` + `messaging`, config in
  `android/app/google-services.json` (Firebase project `right-dcb76`, the same project the server uses).
  - The FCM token is sent as `device_token` to `verifyotppost` → order-status pushes from the admin reach the phone.
  - After login the app subscribes to the `all_users` topic → admin → **Notification** reaches everyone.
  - Tapping a notification opens `data.product_link`; a notification while the app is open shows a dialog.
  - Code: `src/lib/push.ts`, `src/components/PushListener.tsx`, background handler in `index.js`.
  - iOS: not linked yet (no `GoogleService-Info.plist` / APNs key, like the old app) — see `react-native.config.js`.
- **Product links open the app** (Android App Links): `https://righthuman.in/product/show/{variant id}/{staff id?}`.
  The website serves `/.well-known/assetlinks.json` (same fingerprints as the old app); the staff id is kept and
  sent as `staff_id`, like the old `employeeId`. `righthuman://product/{id}` works too.
- **WhatsApp on the product page** sends that product's link (`https://righthuman.in/product/show/{variant id}`)
  to the admin's WhatsApp number (`whatsapp_credentials`), like the old app.

## Structure

```
App.tsx             providers + navigator
src/navigation/     RootNavigator (stack + bottom tabs), router.ts (path-based helpers: router.push('/product/12'))
src/screens/        one file per screen
src/components/     UI kit, product card / grid / rail, banners, address form, Razorpay sheet, HTML view
src/lib/            api.ts (all endpoints), types, assets (image URLs), config, formatting, storage
src/store/          session, cart, wishlist, toasts
src/data/           static copy (FAQs, how it works, video reels) and Indian states
android/, ios/      native projects (package / bundle id com.righthumanapp)
```

Libraries: `@react-navigation/*`, `react-native-screens`, `react-native-safe-area-context`, `react-native-webview`
(Razorpay Checkout, HTML pages), `@react-native-async-storage/async-storage` (session, same as the old app),
`@react-native-vector-icons/ionicons`, `react-native-video` (Videos tab, uploaded video files).
