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
