# Right Human — work report (1 Dec 2026)

The old Laravel project is being replaced by three new parts on the **same database** (no schema changes):

- **API** (Node.js): serves the mobile app, the website and the admin panel
- **Website** (Next.js)
- **Admin panel** (React)

Only the look changes. Features, old URLs and the mobile app's API stay the same.

## Summary

| Part | Status |
| --- | --- |
| Project setup, server config (nginx, PM2, deploy script) | Done |
| Mobile app API (all old `/api/...` endpoints) | Done, live on staging |
| Website (all old pages and features, new design) | Done, live on staging |
| Admin panel — Dashboard, Orders, Tickets, Cancel Orders | Done, committed |
| Admin panel — every other module of the old sidebar | Done and tested locally, **not yet committed / deployed** |
| Go-live on righthuman.in | Not started |

---

## 1. Done

### Mobile app API

- About 85 endpoints of the old `routes/api.php`, with the same paths and the same JSON responses, so the
  current app keeps working without an update.
- 27 public endpoints were compared field by field with the live `righthuman.in/api`: identical.
- Old bugs fixed on the way:
  - Cart checkout and wallet checkout were broken on live; they now work.
  - Two endpoints let anyone change another user's password or delete their account; they are closed.
  - Plain-text passwords and the Razorpay secret are no longer sent in responses.

### Website

- Every old page and URL, on real data: home, categories, product page (with the "Know It All – Watch Now" video),
  search, cart, wishlist, checkout (Razorpay and cash on delivery), OTP login, user dashboard, orders, addresses,
  policies, FAQ and contact pages.
- New design in the logo colours; works on mobile; SEO set up (sitemap, robots, page titles).
- **Referral wallet payout removed** (owner decision). Buyers are still marked active at ₹10,000.

### Admin panel

Login works with the same email and password as the old panel. Staff and managers see only the sections that
**Role Permission** allows; the server now also blocks the rest (before, links were only hidden).

The sidebar matches the old one:

| Section | What it does |
| --- | --- |
| Dashboard | Same 7 totals (orders, customers, staff, managers, products, total sale, today's sale) |
| General Settings | Website Content, Manage Whatsapp, Customer Care, Manage Numbers, FAQs, Website Slider |
| Manage Section → Product Categories | Sections and their category tree (sub categories, brands, attributes, specifications, tax, shipping, return rules) |
| Employee | Add, edit and delete staff and managers |
| Customer | Search, activate/deactivate, delete |
| Gallery | YouTube videos linked to products |
| Payment Gateway | Razorpay settings (the secret is never shown on screen) |
| Notification | Send a push notification to all app users |
| Product | Add/edit with images, PDF and description; status; Show On (featured, deal, published); meta tags |
| Order | All / online staff / offline staff orders, search, order details, status update with app notification and SMS, tracking, invoice print, assign staff, commission, delete |
| Ticket | Support tickets; staff see only theirs |
| Commission | Excel commission, bank statement (filters and CSV download), staff commission |
| Pos Sale | POS billing, POS list, bank/UPI accounts, stock add, stock alerts |
| Role Permission | Choose which sections each employee can open (super admin only) |
| Deeplinking | Product share link for staff |
| Cancel Orders | Products customers looked at but did not buy |

Old admin bugs fixed:

- Saving a commission changed **every** order of that customer; now only that order changes.
- Saving an order status erased the tracking link; it is now kept.
- Most tickets could never be closed because of a spelling mismatch; fixed.
- Editing an employee without typing a password saved an empty password; the old one is now kept.
- Deleting a product attribute could delete the variants of all simple products; it no longer does.
- New passwords are no longer stored in plain text.
- Order, product and customer lists load page by page instead of all at once.

### Added later (Dec 2026, client requests)

| Feature | Where |
|---|---|
| Blog, Ratings & Reviews, photos in product description, new dashboard with staff sales, notification bell | Admin + website |
| Partner referral program: staff invite link → form → admin approves with % → partner link works on app and web → commission on referred customers' delivered orders → admin marks paid | Admin **Referral Program**, website `/partner/join/…`, `/r/…`, dashboard **Refer & Earn**, app Account → **Refer & Earn** (partners only) |
| Login required after 1 minute (window cannot be closed) | Website and app |
| 10 languages: English, Hindi, Bengali, Marathi, Telugu, Tamil, Gujarati, Kannada, Urdu, Malayalam | Website header globe, app Account → Language |

### Not built, on purpose (owner decision)

Old MLM / wallet / withdrawals, lottery, vendors, location (country/state/city), coupons, welcome and shopping
bonus, website banners, category slider, subscription plans, delivery pincodes. These were hidden in the old panel.

---

## 2. Remaining

### Owner to do on staging

1. Put the real SMS key in `FAST2SMS_API_KEY` and reload the API. Without it there are no OTP or order-status SMS.
2. Upload `firebase-credentials.json` to `/var/www/righthuman-secrets/` (`chmod 600`). Without it there are no app
   push notifications.
3. Make `/var/www/legacy/public` writable by the API, so admin image uploads work.
4. Test OTP login on the staging website after step 1.
5. Create a **Google Cloud Translation API key** (restricted to that API, billing on) and put it in
   `GOOGLE_TRANSLATE_API_KEY`. Without it only menu/button words change language; product text stays English.
   Each text is translated once and cached, and `TRANSLATE_DAILY_CHAR_LIMIT` caps the daily spend.
6. Publish a new app build (2.x) so the app gets referral links, Refer & Earn, languages and the 1-minute login.
   The old live app keeps working unchanged.

### Next development steps

1. **Commit and push** the new admin modules (23 changed files), then deploy to staging.
2. **Test the full admin on staging** with real data: add/edit a product, POS bill, slider, notification, permissions.
   So far these were tested only on a local copy of the database.
3. **End-to-end checks not yet done:**
   - real Razorpay payment (tested only against a fake gateway)
   - real SMS and push notifications (no keys locally)
   - the mobile app on a phone, pointed at the new API
   - referral link opening the installed app (App Links need the live `assetlinks.json` on righthuman.in)
   - a referral from a fresh Play Store install: the code is passed in the Play Store link but the app does not
     read the install referrer yet, so such users must open the `/r/…` link again after installing (or log in on web)
4. **Go-live plan**:
   - final copy of the database and the `public/` uploads to the new server
   - point `righthuman.in` to the new server (the app keeps calling `righthuman.in/api`)
   - keep the old site ready as a fallback for a few days

### Security (recommended before go-live)

- **Change the Razorpay key**: the old `buy-now` endpoint exposed the secret.
- **Change the fast2sms key**: it was written in the old code.
- Empty the old plain-text password column (`users.password_show`). This needs the owner's OK.

### Decisions needed from the owner

- **New-product notification:** the old panel tried to notify all users when a product was added, but that Google
  service is shut down, so nothing was sent. Should new products send a notification automatically, or stay manual
  through Notification?
- **Product image resize:** the old panel resized some images to 330×500; uploads are now saved as they are.
  Is that fine?

---

## Where to find details

- Developer handoff: `docs/HANDOFF.md`
- Mobile app, old vs new (done / missing): `docs/APP-COMPARISON.md`
- API references: `api/docs/LEGACY-API.md` (mobile app), `api/docs/WEBSITE-API.md`, `api/docs/ADMIN-API.md`
- Website design notes: `web/DESIGN.md`
