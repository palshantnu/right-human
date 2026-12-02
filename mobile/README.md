# Right Human mobile app (`mobile/`)

New Right Human app for Android and iOS, built with **Expo SDK 58 + Expo Router + TypeScript**.
It replaces the UI of the old React Native app (`righthumanapp`) and keeps its **API calls exactly the same**:
same paths, methods and request bodies, so it works with the existing server (`api/src/routes/legacy.routes.js`)
and the existing database with no changes.

## Run

```bash
cd mobile
npm install
cp .env.example .env.local      # optional: point at staging
npx expo start                  # scan the QR code with Expo Go (Android / iOS)
npm run typecheck
```

Everything works in **Expo Go** (no native modules beyond the Expo SDK). Payments open Razorpay Checkout in a WebView.

Release builds: `npx eas-cli@latest build -p android`. The Android package is `com.righthumanapp` (same as the
old app) and `versionCode` is 17 (old app: 16), so it can ship as an **update to the existing Play Store app**.
That needs the old app's upload keystore in EAS (`eas credentials`).

## Screens

| Tab / screen | What it does | Old app endpoints |
| --- | --- | --- |
| Home | Banners, shop-by-business tiles, quiz + expert CTAs, deals / best / new / featured rails, trust, FAQs | `index?user_id=`, `Allcategory/Machine` |
| Shop | Section categories → businesses → products, quick lists | `Allcategory/{cat}`, `Allproduct/{slug}`, `viewall*` |
| Quiz (Find your business) | 5-question self-assessment → matched products + WhatsApp hand-off | `index` (all products) |
| Learn | Product videos, guides, FAQs | `galleryshow` |
| Account | Profile, orders, cart, wishlist, address, team, wallet, help, policies | see below |
| Product | Gallery, price / advance, options, offers, details, video, similar, Add to cart / Buy now | `productdetails`, `addtocart`, `addtowish`, `removefromwish` |
| Search | Live search | `productSearch/{text}/{user_id}` |
| Cart | Qty + / −, remove | `cartData/{id}`, `addqtytocart`, `removeqtycart`, `removefromcart` |
| Checkout | Address, pay advance (rest COD) / pay full / wallet | `fetchaddress/{id}`, `delivery-address`, `buy-now`, `checkoutcart`, `checkoutcartonline`, `checkoutcartwallet`, `buynow_caseondelivery`, `buynow_online`, `cart_order_cancel`, `direct_order_cancel` |
| Orders | Status tracker, track link, cancel, brochure, help | `orderdata/{id}`, `cancelorder/{id}` |
| Login | Mobile OTP | `loginpostotp`, `verifyotppost`, `userprofile` |
| Profile | Name / email | `userprofile`, `update` |
| Team, Add member, Wallet | MLM dashboard, members, withdrawals | `mlmlist/{id}`, `mlmstore`, `walletrequestsend`, `walletlist` |
| Support, Consult, Contact, FAQs, Pages | Tickets, expert call / WhatsApp, content | `ticketsupport`, `whatsapp_credentials`, `customer_care_number`, `contact`, `faqs`, `about`, `privacy_policy`, `return_policy`, `term_conditions` |

All calls live in [`src/lib/api.ts`](src/lib/api.ts); each function names the endpoint and body it sends.

## Differences from the old app (on purpose)

- **No Razorpay secret in the app.** The old app created Razorpay orders from the phone with the live key
  secret built in. This app opens Razorpay Checkout with the public key only (`gateway_key` from `buy-now`,
  or `EXPO_PUBLIC_RAZORPAY_KEY`) and sends the Razorpay payment id as `razorpay_order_id`, in the same field and
  endpoint as before. Turn on **auto-capture** in the Razorpay dashboard so these payments are captured.
- **No third-party state/city API key.** States come from a built-in list; city is typed.
- `device_token` for `verifyotppost` is a per-install id until push notifications (Firebase) are added.
- Brand: Right Human's own colours (same tokens as the website, `web/DESIGN.md`) and the RH icon from the old app.

## Structure

```
src/app/            screens (Expo Router; (tabs)/ is the bottom tab bar)
src/components/     UI kit, product card / grid / rail, banners, address form, Razorpay sheet, HTML view
src/lib/            api.ts (all endpoints), types, assets (image URLs), config, formatting, secure storage
src/store/          session, cart, wishlist, toasts
src/data/           app copy: quiz, how-it-works, trust badges, FAQs, Indian states
```
