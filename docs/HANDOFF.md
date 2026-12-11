# Right Human — project handoff (as of 1 Dec 2026)

Read this first when continuing the work in a new Claude session.
Owner communicates in Hinglish; reply in Hinglish.

## Goal

Replace the old Laravel project (`right human old/`, local reference only, git-ignored) with:

- `api/` — Node 22 + Express 5 (+ Sequelize/mysql2) on the SAME MySQL database (no schema changes)
- `web/` — Next.js 16 (App Router, TS, Tailwind 4), public website
- `admin/` — React + Vite admin panel
- `deploy/` — nginx configs, PM2 `ecosystem.config.cjs`, `deploy.sh`

Database dump for local testing: `humanrights.sql` (git-ignored). Live DB server is MariaDB 10.11.

## Status

| Phase | What | Status |
| --- | --- | --- |
| 0 | Monorepo base + static website UI | Done |
| 1 | Old mobile-app API ported (`routes/api.php`, ~85 endpoints, same paths and JSON) | Done |
| 2 | Website with full old functionality on real data | Done |
| 3 | Admin panel (old Laravel Blade backend modules) | Done (tested locally) — every old sidebar module |

Details:

- **Phase 1:** `api/docs/LEGACY-API.md`. Code: `api/src/routes/legacy.routes.js`, `api/src/controllers/legacy/*`,
  `api/src/services/legacy/*`, `api/src/utils/legacy/*`. 27 public endpoints were compared field-by-field against
  live `righthuman.in/api` and are identical.
- **Phase 2:** `api/docs/WEBSITE-API.md`. Website API `/api/web/*` (OTP login → JWT). Website keeps the OLD URLs
  (`/product/show/{id}`, `/products/{type}`, `/category/{type}`, `/user/login`, `/user/dashboard`, `/privacypolicy` …).
  Design notes: `web/DESIGN.md`.

## Key decisions (do not undo without asking)

- Old API behaviour kept for the live mobile app (React Native, `righthumanapp/` folder next to this repo):
  same paths, response bodies, PHP 8.1 types, Laravel date formats. Switches in `api/.env`:
  `LEGACY_RETURN_OTP_IN_RESPONSE` (true), `LEGACY_HIDE_SENSITIVE_USER_FIELDS` (true), `LEGACY_HIDE_GATEWAY_SECRET` (true).
- `DB_TIMEZONE=-07:00` — old GoDaddy MySQL session timezone; all stored TIMESTAMPs depend on it.
- Admin access = `users.type` in `1,4,5` (1 super admin, 4 staff, 5 manager), same as the old `AdminLoginController`.
  Login uses email + password against `users` (lowest id wins when emails repeat; `admin@gmail.com` is user id 1).
- **Referral wallet payout removed** (owner decision, 1 Dec 2026). Buyer is still marked `activate = 1` at ₹10,000.
- Theme follows the real logo: primary red-orange `#DC3C0A` (buttons use `#B5300A` for contrast), accent charcoal.
  Real logo: `web/public/images/brand/logo.png`.
- Product page shows the product video in a "Know It All – Watch Now" section (YouTube or mp4 from
  `public/product/videos`).
- Mobile menu drawer renders through a portal (header `backdrop-blur` was clipping it).

## Known issues in the OLD system (fixed or flagged)

- Live cart checkout (`orderSubmitapp`) and wallet checkout are broken in Laravel; Node ports the last working version.
- `users.password_show` stores plaintext passwords → hidden from responses; should be emptied/dropped.
- `buy-now` exposed the Razorpay secret → hidden; **rotate the Razorpay key**.
- fast2sms key was hardcoded in old code → **rotate it**; Node reads `FAST2SMS_API_KEY` from `.env`.
- Old `/user/change/password` and `/userdeleteupdate` allowed account takeover/deletion → not ported / fixed.

## Staging server (Hostinger VPS, Ubuntu)

- Code: `/var/www/righthuman` (git clone of GitHub `palshantnu/right-human`, branch `main`)
- Domains: `api.righthumanproduct.com`, `web.righthumanproduct.com`, `admin.righthumanproduct.com`
- Deploy: `cd /var/www/righthuman && ./deploy/deploy.sh` (PM2 apps `api`, `web`)
- Old Laravel `public/` assets on server: `/var/www/legacy/public` (`LEGACY_PUBLIC_PATH`)
- Secrets folder (outside repo): `/var/www/righthuman-secrets/` (Firebase JSON goes here)
- `api/.env` was fixed on 1 Dec: `USERS_ROLE_COLUMN=type`, `ADMIN_ROLE_VALUES=1,4,5`, `DB_TIMEZONE=-07:00`.

### Pending on staging (owner to do)

1. Put the real key in `FAST2SMS_API_KEY` (currently a placeholder line) → `pm2 reload api --update-env`.
2. Upload `firebase-credentials.json` (from `right human old/storage/app/firebase/`) to
   `/var/www/righthuman-secrets/`, `chmod 600`. `FIREBASE_CREDENTIALS_PATH` is already set.
3. Test website OTP login on staging after step 1.

## Dec 2026 additions

New admin dashboard (staff sales, charts), notification bell, Blog, Ratings & Reviews, photo upload in the text
editor. These need 3 NEW tables (`blogs`, `product_reviews`, `admin_activities`) — additive only, created by
`npm run migrate -w api` (run automatically by `deploy/deploy.sh`). Details: `api/docs/ADMIN-API.md`.

Later in Dec 2026 (client requests):

- **Partner referral program** (replaces the old MLM idea; old MLM / wallet stays off). Staff create an invite link for a
  customer they choose (personal, one use) →
  that customer fills `/partner/join/{code}` → staff + admin see the request in admin **Referral Program** → admin approves
  with a commission % → the partner gets `https://righthuman.in/r/{code}` (opens the app via App Links, else the
  website) → customers who log in for the first time through it are linked to the partner → commission per order,
  earned when the order is Delivered/Completed, admin marks it paid. Partners (only they) see **Refer & Earn** on web
  dashboard and in the app Account tab. Tables: migration `002_referral_program.sql`. Code: `api/src/services/referral.service.js`.
  The live app is not affected: `verifyotppost` only accepts an extra optional `ref_code`, response unchanged.
- **1-minute login**: logged-out visitors get a login window they cannot close after 60 s of each visit (reloads do
  not reset it; a new visit starts after the site/app was closed for 30 min). Web: `web/src/components/shop/LoginGate.tsx` (policy pages, partner form, account
  deletion page and search bots are exempt). App: `mobile/src/components/LoginGate.tsx` (Android back does nothing).
- **10 languages** (English, Hindi, Bengali, Marathi, Telugu, Tamil, Gujarati, Kannada, Urdu with right-to-left,
  Malayalam). Text goes through `POST /api/web/translate`: built-in words (`api/src/data/ui-translations.js`) → DB
  cache (`003_translations.sql`) → Google Cloud Translation. **Needs `GOOGLE_TRANSLATE_API_KEY`** in `api/.env`;
  without it only menu/button words change language. Web: globe switcher in the header + `PageTranslator`
  (put `translate="no"` on anything that must not be translated). App: Account → Language; the UI kit (`ui.tsx`)
  translates its text, product names and descriptions too.

- **Right Human AI (OpenAI, phase 1 + 2)**: chat on website (Business idea, Find a product, My orders), AI search,
  app chat, admin **AI Assistant** (usage/cost, conversations, Knowledge Center, kill switch). Facts only from fixed DB
  tools; key only in `api/.env` (`OPENAI_API_KEY`, `OPENAI_MODEL`, `AI_ENABLED=true`). Migration `006_ai.sql`, nginx
  `location /api/ai/chat` block. Full details, setup and test results: `docs/AI-FEATURES.md`.

- **App catches up with the website** (Dec 2026): product photos with thumbnails + full-screen pinch/double-tap zoom
  (`mobile/src/components/ImageViewer.tsx`), AI picks in search, AI Order Assistant, partner invite form
  (`/partner/join/{code}` screen + Android App Link). New login design on website (`/user/login`, 1-minute popup) and app.
  `verifyotppost` accepts an optional `want_token: 1` (new app only) and then adds `token`; without it the response is unchanged.

## Local testing approach

- A throwaway MySQL (Homebrew `mysqld`, port 3399) loaded with `humanrights.sql`; Razorpay keys in that copy are
  replaced with dummies so nothing hits the real gateway. Never test write endpoints against production.
- Run API on port 5001 locally (macOS AirPlay uses 5000).
- Local `node` is v26; project targets Node 22 (use Node 22 on the server).

## Phase 3 (admin panel)

Old admin = Laravel Blade backend in `right human old/routes/web.php` (routes with `{name}` prefix).
API reference: `api/docs/ADMIN-API.md`. Sidebar (same items/order/permission rules as the old
`layouts/admin.blade.php`): `admin/src/config/menu.js`. Admin uploads go to `LEGACY_PUBLIC_PATH` (old Laravel `public/` folders).
Permissions: `rolepermission` JSON per user (type 1 = everything), enforced in API and UI.
Admin theme uses the same brand colours as the website.

Scope (owner decision, 1 Dec 2026): exactly the old sidebar — Dashboard, General Settings (Website Content, Manage
Whatsapp, Customer Care, Manage Numbers, FAQs, Website Slider), Manage Section → Product Categories, Employee, Customer,
Gallery, Payment Gateway, Notification, Product, Order, Ticket, Commission, Pos Sale (Pos Sale, Pos List, Add Bank,
Stock Add, Stock Alert List), Role Permission, Deeplinking (staff), Cancel Orders. **No MLM / referral**; lottery,
vendors, location, coupons, bonuses, banners and subscription plans (hidden in the old panel) are not ported.
