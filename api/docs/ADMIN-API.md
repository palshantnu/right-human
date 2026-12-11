# Admin API (`/api/admin/*`)

Backend for the new admin panel (`admin/`), ported from the old Laravel Blade backend
(`right human old/routes/web.php`). Same database, same rules; only the UI is new.

## Auth and permissions

- Login: `POST /api/auth/login` (email + password, `users` table) → JWT. Admin = `users.type` in `1,4,5`.
- Every `/api/admin/*` request: `Authorization: Bearer <jwt>`.
- Section access uses the old per-user JSON in `rolepermission.permission`
  (`{"order":"on","product":"off",...}`), see `src/middlewares/adminPermission.js`.
  The old panel only hid sidebar links; the new API also enforces them.
- `users.type = 1` (super admin) gets every permission.
- Responses: `{ status, message, data }`; lists are Laravel paginators; errors are Laravel-style (`422 { message, errors }`).

## Batch 1 — dashboard, orders, tickets, cancel orders

| Method | Path | Old route | Who |
| --- | --- | --- | --- |
| GET | `/session` | (layout) | any admin — user, permissions, site name/logo |
| GET | `/dashboard` | `super-admin/dashboard` | type 1 |
| GET | `/orders?scope=all\|online\|offline\|pos&q=&page=&per_page=` | `orders/show/all`, `order/show/{status}`, `poslist/show/all`, `search_order` | `order` or `possale` |
| GET | `/orders/:id` | `orders/show/all/detail/{id}` + `orders/invoice/print/{id}` | `order` or `possale` |
| POST | `/orders/:id/process` `{payment_status, order_status, track_link}` | `orders/processing/{id}` | `order` or `possale` |
| PUT | `/order-details/:detailId/track` `{tracklink, tracknumber}` | `updatetracklink` | `order` or `possale` |
| POST | `/orders/:id/assign-staff` `{staff_id}` | `assignstaffupdate` | type 1, 5 |
| POST | `/orders/:id/commission` `{commission_amount}` | `ordercommisionupdate` | type 1, 5 |
| DELETE | `/orders/:id` | `orders/delete/{id}` | type 1, 5 |
| GET | `/staff` | (users where type = 4) | any admin |
| GET | `/cancel-orders?page=` | `cancel_orders` | `possale` or `cancelorders` |
| GET | `/tickets` | `ticketsupport` | any admin (staff: only assigned to them) |
| PATCH | `/tickets/:id/status` `{status}` | `status/{id}` | any admin |
| POST | `/tickets/:id/assign` `{assigned_to}` | `assignStaff` | type 1, 5 |
| DELETE | `/tickets/:id` | `ticketdelete/{id}` | type 1, 5 |

### Behaviour notes

- **Order status update** sends, like before, one Firebase push per order line (title `RightHuman - <product>`,
  body = status text) and one fast2sms DLT SMS (template `FAST2SMS_ORDER_TEMPLATE_ID`, default `188236`,
  variables `order_number|status|tracking_id`). Both are best-effort and never block the update.
  Without `FAST2SMS_API_KEY` / Firebase credentials they are skipped (logged).
- The old status form did not send `track_link`, which wiped `orders.track_link` on every save; the new panel sends the
  current value back so it is kept.
- **Commission:** the old code set `staffpercent`/`status` on **every** order of that customer
  (`where user_id`); the new code updates only the order being edited.
- **Order lists** are paginated server-side (the old page loaded all ~2,000 orders at once). Search uses the same three
  fields (customer phone, order number, line track number) without the duplicate rows the old join produced.
- **Tickets:** the app creates tickets with status `open in progress`; the old page toggled on `open in-progress`, so
  most tickets could not be closed. Now: open (either spelling) ↔ `closed`.
- Order detail returns both total sets the old pages computed (`screen_totals` = order page, `invoice_totals` = print
  page) because they differed (qty-multiplied subtotal and advance only for `liststatus = 1` on screen).

## Batch 2–5 — every other module of the old sidebar

Scope (owner, 1 Dec 2026): exactly the old sidebar. **Not ported:** MLM / referral / wallet / withdrawals, lottery,
vendors, location, coupons, bonuses, subscription plans, banners, category slider, delivery pincodes (hidden in the old
panel and not wanted).

Uploads are written to `LEGACY_PUBLIC_PATH/<same folder as Laravel>` (e.g. `images/sliders`, `product/images1`), so the
website, the app and old image URLs keep working. Requests with files are `multipart/form-data`.

| Section | Endpoints | Permission |
| --- | --- | --- |
| FAQs, Website Slider, Gallery, Notification, Add Bank, Sections | `GET/POST /r/:resource`, `GET/POST/DELETE /r/:resource/:id`, `PATCH /r/:resource/:id/status` — resources: `faqs`, `website-sliders`, `gallery`, `notifications`, `banks`, `section-categories` (see `services/admin/resources.js`) | `faqs`, `websiteslider`, `gallery`, `notification`, `possale`, `managesection` |
| Website Content / Manage Whatsapp / Customer Care / Manage Numbers / Payment Gateway | `GET/POST /settings/{website-content,whatsapp,customer-care,numbers,payment-gateway}` | `websitecontent`, `managewhatsapp`, `customercare`, `managenumber`, `paymentgateway` |
| Change password (super admin login, user id 1) | `POST /settings/password` | type 1 |
| Product Categories (tree) | `GET /sections/:id/tree`, `GET /categories/:id`, `GET /categories/:id/child-defaults`, `POST /categories`, `POST /categories/:id`, `PATCH /categories/:id/status`, `DELETE /categories/:id`, `DELETE /category-items/{brand,attribute,specification}/:id` | `managesection` or `productcategories` |
| Product | `GET /products?q=&page=`, `GET/POST /products/:id`, `POST /products`, `PATCH /products/:id/status`, `POST /products/:id/show-on`, `POST /products/:id/meta`, `DELETE /products/:id` | `product` |
| Pos Sale | `POST /pos/orders` (JSON, see `services/admin/pos.service.js`), `GET /pos/customer?phone=`, `POST /stock`, `GET /stock-alerts` | `possale` |
| Customer | `GET /customers?q=&page=`, `PATCH /customers/:id/status`, `DELETE /customers/:id` | `customer` |
| Employee | `GET /employees[?role=4\|5]`, `POST /employees`, `POST /employees/:id`, `DELETE /employees/:id` | `employee` |
| Role Permission | `GET /role-permissions?user_id=`, `POST /role-permissions` | type 1 |
| Commission | `GET /commission/excel`, `GET /commission/bank-statement`, `GET /commission/staff` (staff: own only) | any admin |
| Selects | `GET /options/{sections,categories,products}` | any admin |

### Changes from the old behaviour (bugs / security)

- Plain-text passwords (`users.password_show`) are no longer written; employee/admin password changes clear it.
  Editing an employee without a new password keeps the old one (the old form re-hashed an empty password).
- Payment gateway secret is never sent to the browser; empty = keep the saved secret.
- Product create: the old code sent a push through Google's retired legacy FCM API (it no longer delivered).
  Use **Notification** to announce new products.
- Product images are stored as uploaded (the old Intervention resize to 330×500 is not repeated).
- Category delete refuses while sub categories exist (the old code left them orphaned); deleting an attribute no
  longer deletes product variants (the old cascade matched every simple product, which all use `attribute_id = 1`).
- Website Slider update / category settings work as before; customer list, product list are paginated with search.
- Staff deeplink = `VITE_WEBSITE_URL/product/show/{variant}/{staff id}` (as before).

## Dec 2026 additions — dashboard, notifications, blog, ratings & reviews, photos in descriptions

**New tables** (additive, nothing old is changed): `blogs`, `product_reviews`, `admin_activities`
(+ `rh_migrations` bookkeeping). File: `api/migrations/001_blogs_reviews_activities.sql`, applied by
`npm run migrate -w api` (deploy.sh runs it before reloading the API; safe to run again).

| Feature | Endpoints | Who |
| --- | --- | --- |
| Dashboard | `GET /admin/dashboard?range=today\|week\|month\|year\|custom&from=&to=` → cards (with % change vs previous period), daily/monthly sales series, order status, top products, **staff sales**, tickets, recent orders | any admin; staff (type 4) get their own orders only |
| Notifications (bell) | `GET /admin/activities?limit=` → admin changes (logged automatically for every successful write under `/api/admin`) + new orders, tickets, customers, customer reviews | any admin; staff see their own |
| Photos in rich text | `POST /admin/editor-image` (multipart `file`, JPG/PNG/WebP/GIF ≤ 5 MB) → `{ url }` (saved in `LEGACY_PUBLIC_PATH/images/editor`) | `product` or `websitecontent` |
| Blog (admin) | `/admin/r/blogs` (generic CRUD + status) — cover image saved in API storage (`blogs/x.jpg`) | `websitecontent` |
| Blog (public) | `GET /api/blogs`, `GET /api/blogs/:slug` (published only) | public (website `/blog`) |
| Reviews (admin) | `/admin/r/reviews?status=0\|1\|2` CRUD; `PATCH .../:id/status` 0 waiting, 1 shown, 2 hidden. Added by admin = shown at once | `product` |
| Reviews (public) | `GET /api/web/products/:productId/reviews` → average, count, breakdown, items; `POST` same path (logged-in customer, waits for approval, one per customer per product) | public / customer |

## Dec 2026 — partner referral program and languages

**New tables** (additive): `referral_invites`, `referral_partners`, `referral_users`, `referral_commissions`
(`002_referral_program.sql`) and `translations` (`003_translations.sql`).

| Feature | Endpoints | Who |
| --- | --- | --- |
| Invite links | `GET /admin/referrals/users?q=` (search customers to choose), `GET /admin/referrals/invites`, `POST /admin/referrals/invites { user_id, label? }` → `{ id, code, url, user }` (`/partner/join/{code}`), `PATCH /admin/referrals/invites/:id/status { status: 0\|1 }`. An invite is **personal**: made for one chosen customer, only that customer's mobile number can send the form, and it closes after one use (`used_at`, migration `004`). Approval makes that customer the partner | any admin; staff see their own |
| Partner requests / partners | `GET /admin/referrals/partners?status=0\|1\|2\|3` (0 waiting, 1 approved, 2 rejected, 3 paused) with totals; `GET /admin/referrals/partners/:id` → partner, customers, commissions | any admin; staff see their own |
| Approve | `POST /admin/referrals/partners/:id/approve { commission_percent 0.1–50, note? }` → creates/links the customer account by phone and the ref link `https://righthuman.in/r/{code}` | super admin / manager (type 1, 5) |
| Status / % | `PATCH /admin/referrals/partners/:id/status { status: 1\|2\|3 }`, `PATCH /admin/referrals/partners/:id/percent { commission_percent }` (new orders only) | type 1, 5 |
| Mark paid | `POST /admin/referrals/commissions/pay { ids: [], note? }` — only *earned* rows (order Delivered/Completed) | type 1, 5 |
| Public | `GET/POST /api/web/referral/invite/:code` (form, 10 per 15 min per IP), `GET /api/web/referral/code/:code` → `{ valid, partner_name }` | public |
| Partner's own view | `GET /api/web/account/referral` (JWT) and `GET /api/app/referral/:userId` (app) → `null` for normal customers | partner |
| Linking a customer | optional `ref_code` in `POST /api/web/auth/verify-otp` and in legacy `POST /api/verifyotppost` (response unchanged). Links only customers with no partner and no orders yet | — |
| Languages | `GET /api/web/languages`; `POST /api/web/translate { lang, texts: [], format?: 'html' }` → `{ english: translated }` (≤ 150 texts / 60k chars, 120 per min per IP). Built-in words → `translations` cache → Google (`GOOGLE_TRANSLATE_API_KEY`); English when no key | public (website + app) |

Commission rows are created/updated from the orders of referred customers every time partner data is read
(`syncCommissions`): order status 3/5 → earned, 4 → cancelled, else pending; paid rows never change.

### Referral tracking (migration `005`)

| Feature | Endpoints | Who |
| --- | --- | --- |
| Visit / click | `POST /api/web/referral/visit { code, visitor_id, source: web\|app\|install\|manual }` → `{ valid, partner_name, attribution_days }`. One `referral_visits` row per visitor + partner (`hits` = clicks); IP stored only as a hash. 30 per min per IP | public (website `/r/…`, app link, Play install referrer, typed partner code) |
| Login | `visitor_id` (optional, new) in `POST /api/web/auth/verify-otp` and legacy `POST /api/verifyotppost` (response unchanged) | — |
| Attribution | **First-touch**: the earliest partner link this visitor opened inside the attribution window wins; else the `ref_code` sent at login. Latest link = `referral_users.last_partner_id` (reports only). `via` = link / install / manual | — |
| Settings | `GET /admin/referrals/settings` → `{ attribution_days }`; `PUT { attribution_days 1–365 }` (default 30) | read: any admin; change: type 1, 5 |
| Report | `GET /admin/referrals/report?from=&to=` → totals + per partner: clicks, visitors, registered, pending (not logged in, inside window), expired, conversion %, joined, lost_to_first_touch, orders, sales, commission pending/earned/paid | any admin; staff see their own partners |

## Dec 2026 — AI Assistant

`/admin/ai/*`: settings (kill switch, features, notice; managers change), usage/cost, conversation review, Knowledge
Center (CRUD, approve/archive by managers, import FAQ + policies as drafts). Endpoints, tables and rules:
`docs/AI-FEATURES.md`.

