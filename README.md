# Right Human

Monorepo for the Right Human platform. It replaces the old Laravel project and stays
compatible with the existing MySQL database, the API paths and response formats
(used by the live mobile app), and the website URLs.

| App      | Stack                                   | Local URL               | Staging URL                              |
| -------- | --------------------------------------- | ----------------------- | ---------------------------------------- |
| `api/`   | Node.js 22 + Express 5 + Sequelize      | http://localhost:5000   | https://api.righthumanproduct.com        |
| `web/`   | Next.js 16 (App Router, TS, Tailwind 4) | http://localhost:3000   | https://web.righthumanproduct.com        |
| `admin/` | React 19 + Vite + React Router + Axios  | http://localhost:5173   | https://admin.righthumanproduct.com      |
| `mobile/`| React Native CLI 0.88 + React Navigation | `npm start` + `npm run android` | uses the old app API on righthuman.in      |
| `deploy/`| nginx configs, PM2 file, deploy script  |                         |                                          |

```
righthuman/
├── api/       Express REST API (all routes under /api, like Laravel's routes/api.php)
├── web/       Public website (SEO-first, SSG/ISR)
├── admin/     Admin panel (static SPA)
├── mobile/    Android / iOS app (React Native CLI); not an npm workspace, see mobile/README.md
├── deploy/    ecosystem.config.cjs, nginx/*.conf, deploy.sh
├── package.json   npm workspaces + root scripts
└── README.md
```

---

## 1. Requirements

- Node.js **22 LTS** (≥ 22.12; see `.nvmrc`) and npm ≥ 10
- MySQL 5.7+/8 with the **existing** Laravel database (or a copy of it)
- On the VPS: nginx, PM2, certbot

## 2. Run locally

```bash
npm install                                   # installs all 3 apps (npm workspaces)

cp api/.env.example   api/.env                # then fill in DB_* and JWT_SECRET
cp web/.env.example   web/.env.local          # set local URLs (below)
cp admin/.env.example admin/.env.local        # VITE_API_URL=http://localhost:5000

npm run dev:api      # http://localhost:5000/api/health
npm run dev:web      # http://localhost:3000
npm run dev:admin    # http://localhost:5173
```

Local values for `web/.env.local`:

```
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_API_URL=http://localhost:5000
API_INTERNAL_URL=http://localhost:5000
ALLOW_INDEXING=false
```

> **macOS:** the AirPlay Receiver (Control Center) listens on port 5000 and answers `403`.
> Either turn it off (System Settings → General → AirDrop & Handoff → AirPlay Receiver)
> or run the API on another port locally (`PORT=5001` in `api/.env`) and point
> `API_INTERNAL_URL`, `NEXT_PUBLIC_API_URL` and `VITE_API_URL` at it.

To create a Laravel-compatible password hash (e.g. for a test admin):

```bash
npm run hash:password -w api -- "my-password"
```

### Root scripts

| Script               | What it does                                     |
| -------------------- | ------------------------------------------------ |
| `npm run dev:api`    | API with `node --watch`                          |
| `npm run dev:web`    | Next.js dev server (port 3000)                   |
| `npm run dev:admin`  | Vite dev server (port 5173)                      |
| `npm run build:web`  | Next.js production build (`output: standalone`)  |
| `npm run build:admin`| Vite build → `admin/dist`                        |
| `npm run start:api`  | API in production mode (without PM2)             |
| `npm run typecheck:web` | TypeScript check of the website               |

---

## 3. Environment variables

Only `.env.example` files are committed; real `.env` files are git-ignored.

### `api/.env`

| Variable | Purpose |
| --- | --- |
| `PORT` (5000), `HOST` | Listen port / bind address (`127.0.0.1` in production) |
| `NODE_ENV` | `production` on servers |
| `APP_URL` | Public API URL, used for `/storage/...` file URLs |
| `TRUST_PROXY` | Number of proxies in front (nginx = `1`), for real client IPs |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASS` | Existing Laravel database (`humanrights`) |
| `DB_TIMEZONE` | MySQL session time zone. Keep `-07:00` (the old server's), otherwise all dates shift |
| `LEGACY_*`, `APP_TIMEZONE`, `FAST2SMS_*`, `FIREBASE_CREDENTIALS_PATH` | Old-API compatibility settings, see `api/docs/LEGACY-API.md` |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | JWT signing (≥ 32 chars in production) |
| `ENABLE_SANCTUM_TOKENS` | Accept legacy Laravel Sanctum tokens (`id\|plaintext`) |
| `SANCTUM_EXPIRATION_MINUTES`, `SANCTUM_TOKENABLE_TYPES` | Mirror Laravel's `sanctum.expiration` and the `tokenable_type` values |
| `BCRYPT_ROUNDS` | Cost for new hashes (Laravel 11: 12, older: 10) |
| `USERS_PHONE_COLUMN`, `USERS_ROLE_COLUMN`, `ADMIN_ROLE_VALUES` | Map the existing `users` table (which column holds phone/role, which role values are admin) |
| `CORS_ORIGINS` | Comma-separated browser origins (web + admin). Requests without `Origin` (mobile app) are always allowed |
| `BODY_LIMIT`, `RATE_LIMIT_*`, `LOGIN_RATE_LIMIT_MAX` | Request limits |
| `STORAGE_PATH`, `UPLOAD_MAX_MB` | Upload folder served at `/storage/*` |

### `web/.env`

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Canonical site URL (canonical tags, sitemap, OG) |
| `NEXT_PUBLIC_API_URL` | Public API URL (browser calls, image URLs) |
| `NEXT_PUBLIC_ASSET_URL` | Where old `public/` images are served (default: the API URL) |
| `API_INTERNAL_URL` | API URL for server-side fetches (`http://localhost:5000`) |
| `ALLOW_INDEXING` | `false` = staging (noindex everywhere). `true` only on the live domain |
| `REVALIDATE_SECONDS` | ISR interval (default 300) |
| `TRAILING_SLASH` | `false` → `/about`, `true` → `/about/` (match the old site) |
| optional | `NEXT_PUBLIC_SITE_DESCRIPTION`, `NEXT_PUBLIC_TWITTER_HANDLE`, `NEXT_PUBLIC_SOCIAL_LINKS`, `NEXT_PUBLIC_CONTACT_EMAIL`, `NEXT_PUBLIC_CONTACT_PHONE`, `GOOGLE_SITE_VERIFICATION`, `IMAGE_REMOTE_ORIGINS` |

> `NEXT_PUBLIC_*`, `ALLOW_INDEXING` and `TRAILING_SLASH` are applied at **build time**
> (static pages are pre-rendered). After changing them, rebuild (`./deploy/deploy.sh`).

### `admin/.env`

| Variable | Purpose |
| --- | --- |
| `VITE_API_URL` | API base URL (inlined at build time) |

---

## 4. Architecture notes

### API (`api/src`)

```
config/       env.js (the only place reading process.env), database.js (Sequelize, sync disabled)
routes/       index.js mounts everything under /api; admin.routes.js = /api/admin/* (auth + admin)
controllers/  thin HTTP layer
services/     business logic (auth, tokens, users, contact)
models/       Existing tables only: users, personal_access_tokens
middlewares/  auth (JWT + Sanctum), role, validate (zod), upload (multer), rate limits, errors, 404
validators/   zod schemas per route + rules.js (Laravel-style messages)
utils/        response.js (ALL response shapes), password.js (bcrypt $2y$), pagination, logger
```

**Old Laravel API (mobile app)**: every route of the old `routes/api.php` (`/api/index`, `/api/login`,
`/api/addtocart`, `/api/checkoutcart`, …) is ported with the same paths and response bodies.
See **[api/docs/LEGACY-API.md](api/docs/LEGACY-API.md)** for how compatibility is kept, what was verified
against the live server, intentional differences and security issues found.

**Website API** (`/api/web/*`, OTP login → JWT): catalog, cart, wishlist, addresses, checkout with Razorpay,
orders, wallet, MLM. See **[api/docs/WEBSITE-API.md](api/docs/WEBSITE-API.md)**.

**Other new endpoints (admin)**

| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| GET | `/api/health` | – | 200 with DB up, 503 when DB is down |
| POST | `/api/auth/login` | – | `email` **or** `phone` + `password` → JWT |
| POST | `/api/auth/logout` | Bearer | Deletes the Sanctum token row; JWT clients drop the token |
| GET | `/api/auth/me` | Bearer | `{ user, is_admin }` |
| GET | `/api/admin/users?page=&per_page=&search=` | Admin | Laravel paginator shape |
| POST | `/api/admin/uploads` | Admin | multipart `file` → `/storage/uploads/...` |

**Database safety:** `sequelize.sync()` and `Model.sync()` throw. Models list existing
columns only (snake_case, `created_at`/`updated_at`). In production, give the DB user only
`SELECT, INSERT, UPDATE, DELETE` on the schema.

**Passwords:** `bcryptjs` verifies Laravel `$2y$` hashes. New hashes are written with the
`$2y$` prefix, so Laravel's `Hash::check()` also accepts them.

**Tokens:**
- New logins get a JWT (`Authorization: Bearer <jwt>`).
- With `ENABLE_SANCTUM_TOKENS=true`, legacy tokens `"<id>|<plaintext>"` are checked like
  Laravel Sanctum does: SHA-256 of the plaintext against `personal_access_tokens.token`, plus
  `tokenable_type`, `expires_at` (if the column exists) and the optional expiration. On use,
  `last_used_at` is updated. Mobile users who are already logged in stay logged in.

**Response format:** everything goes through `api/src/utils/response.js`:

```jsonc
// success
{ "status": true, "message": "...", "data": { } }
// 422 validation (Laravel ValidationException)
{ "message": "The email field is required. (and 1 more error)", "errors": { "email": ["The email field is required."] } }
// 401 / 403 / 404
{ "message": "Unauthenticated." }
// paginated list → data = Laravel LengthAwarePaginator
{ "status": true, "message": "...", "data": { "current_page": 1, "data": [], "last_page": 1, "per_page": 15, "total": 0, "from": null, "to": null, "links": [], ... } }
```

### Website (`web/src`)

```
app/           routes: / , /about, /contact, /login, /blog, /blog/[slug]
               layout.tsx (root metadata), not-found.tsx, error.tsx, sitemap.ts, robots.ts,
               manifest.ts, icon.svg, apple-icon.tsx, og/route.tsx (dynamic OG images)
components/    layout/, seo/ (JsonLd, Breadcrumbs), ui/ (AppImage, Container, PageHeader), forms/, blog/
lib/           api.ts (server → API_INTERNAL_URL, browser → NEXT_PUBLIC_API_URL), seo.ts, structured-data.ts, blog.ts
config/        site.ts, endpoints.ts (API paths), redirects.ts (301s from old URLs)
types/
```

- **Rendering:** server components by default; client components only for the contact and login forms.
  Content pages and `/blog/[slug]` use SSG + ISR (`REVALIDATE_SECONDS`) through the fetch cache;
  `generateStaticParams` pre-renders known posts, new slugs render on first request.
  If the API is down at build time, the build still succeeds (lists fall back to empty).
- **SEO:** every page has `generateMetadata` → `buildMetadata()` (canonical, OG, Twitter, robots).
  It also covers one `<h1>` per page, JSON-LD (Organization + WebSite on the home page,
  BreadcrumbList, BlogPosting), `next/image` (`AppImage` requires `alt`), `next/font`,
  a real 404 status, a sitemap with API content, and robots.txt.
- **Indexing switch (`ALLOW_INDEXING`):**
  - `false` (staging): robots.txt `Disallow: /`, `<meta name="robots" content="noindex, nofollow">`
    on every page, plus an `X-Robots-Tag` header from Next and nginx.
  - `true` (live): normal indexing. `/login` and 404 pages remain `noindex`.
- **Old URLs:** add 301s to `web/src/config/redirects.ts`. Set `TRAILING_SLASH` to match the old site.
- **Blog API:** `/api/blogs` and `/api/blogs/{slug}` (paths in `config/endpoints.ts`) are not
  part of this base API yet. Point them at the real endpoints when the blog module is built.

### Admin (`admin/src`)

```
api/          client.js (Axios: JWT interceptor, 401 → /login), auth.js, users.js
context/      AuthContext (login/logout/me, admin check), ToastContext
routes/       ProtectedRoute (admin only), GuestRoute
layouts/      AdminLayout (sidebar + topbar + content, responsive)
components/   ui/ Table, Pagination, Modal, FormInput, Button, Loader, Toast · layout/ Sidebar, Topbar
pages/        Login, Dashboard, Users (search + pagination via URL), Settings, NotFound
```

`index.html` has `noindex, nofollow`, and so do `public/robots.txt` and the nginx headers.

---

## 5. Compatibility checklist (do this before switching traffic)

Compare these with real responses from the old Laravel API and adjust them in **one** place:

1. **Response envelope and messages**: `api/src/utils/response.js`.
2. **Validation messages**: `api/src/validators/rules.js`.
3. **Login request/response fields** (e.g. was it `email`/`password`, and did the old app
   read `data.token` or `token`?): `api/src/controllers/auth.controller.js`.
4. **`GET /api/user`**: Laravel's scaffold returned the bare user (no envelope). If the app
   expects that, change the controller to `res.json(req.user)`.
5. **users table columns**: `USERS_PHONE_COLUMN`, `USERS_ROLE_COLUMN`, `ADMIN_ROLE_VALUES`.
   Add any other columns the app reads to `api/src/models/User.js`.
6. **Sanctum**: `SANCTUM_TOKENABLE_TYPES` (`App\Models\User` vs `App\User`) and `SANCTUM_EXPIRATION_MINUTES`.
7. **Dates**: keep `DB_TIMEZONE=-07:00` (verified against the live API).
8. **Pagination URLs** keep the query string (like `->withQueryString()`).
9. **Every old route** used by the mobile app must exist with the same path and method.

---

## 6. VPS setup (first time, Ubuntu 22.04/24.04)

```bash
# Node 22, nginx, PM2, certbot
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs nginx git certbot python3-certbot-nginx
sudo npm install -g pm2

# Code
sudo mkdir -p /var/www/righthuman /var/www/certbot
sudo chown -R $USER:$USER /var/www/righthuman
git clone <your-repo-url> /var/www/righthuman
cd /var/www/righthuman

# Env files (fill in real values)
cp api/.env.example api/.env       # NODE_ENV=production, HOST=127.0.0.1, DB_*, JWT_SECRET,
                                   # APP_URL=https://api.righthumanproduct.com,
                                   # CORS_ORIGINS=https://web.righthumanproduct.com,https://admin.righthumanproduct.com
cp web/.env.example web/.env       # staging values are already in the example (ALLOW_INDEXING=false)
cp admin/.env.example admin/.env   # VITE_API_URL=https://api.righthumanproduct.com
chmod 600 api/.env web/.env admin/.env

# Old Laravel uploads: either point STORAGE_PATH at Laravel's storage/app/public,
# or copy them:  rsync -a /path/to/laravel/storage/app/public/ api/storage/

# SSL: one certificate for the three staging hosts (DNS A records must point to this VPS)
sudo certbot certonly --nginx --cert-name righthumanproduct.com \
  -d api.righthumanproduct.com -d web.righthumanproduct.com -d admin.righthumanproduct.com

# nginx
sudo cp deploy/nginx/righthuman-staging.conf /etc/nginx/sites-available/righthuman.conf
sudo ln -sf /etc/nginx/sites-available/righthuman.conf /etc/nginx/sites-enabled/righthuman.conf
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx

# Build + start everything
./deploy/deploy.sh

# Start PM2 on boot (run the command it prints, then save)
pm2 startup systemd
pm2 save
```

## 7. Deploying updates

```bash
cd /var/www/righthuman && ./deploy/deploy.sh          # BRANCH=main by default
BRANCH=develop ./deploy/deploy.sh
```

`deploy.sh` does: `git pull` → `npm ci` → build web (copied to `web/.release`, so the running
server is never touched mid-build) → build admin → `pm2 startOrReload` (api, web, zero-downtime
in cluster mode) → `nginx -t && reload` → health checks.

Useful: `pm2 status`, `pm2 logs api`, `pm2 logs web`, `pm2 monit`.
`API_INSTANCES` / `WEB_INSTANCES` env vars control the instance counts (defaults 2 / 1).
Rate limits use an in-memory store, so each API instance counts separately.

## 8. Going live (righthuman.in)

1. DNS for `righthuman.in`, `www.righthuman.in`, `api.righthuman.in`, `admin.righthuman.in` → VPS.
2. Certificate:
   `sudo certbot certonly --nginx --cert-name righthuman.in -d righthuman.in -d www.righthuman.in -d api.righthuman.in -d admin.righthuman.in`
3. In `deploy/nginx/righthuman-production.conf`, set `$rh_web_canonical_host` (non-www or www,
   whichever Google has indexed today). Then:
   `sudo cp deploy/nginx/righthuman-production.conf /etc/nginx/sites-available/righthuman.conf`
4. Update env values:
   - `web/.env`: `NEXT_PUBLIC_SITE_URL=https://righthuman.in` (same host as the canonical switch),
     `NEXT_PUBLIC_API_URL=https://api.righthuman.in`, `ALLOW_INDEXING=true`
   - `api/.env`: `APP_URL=https://api.righthuman.in`,
     `CORS_ORIGINS=https://righthuman.in,https://www.righthuman.in,https://admin.righthuman.in`
   - `admin/.env`: `VITE_API_URL=https://api.righthuman.in`
5. `./deploy/deploy.sh` (rebuilds with the new values and reloads nginx).
6. Check: `curl -I https://www.righthuman.in/about` → 301 to canonical, `/robots.txt` allows,
   `/sitemap.xml` lists the pages, and the old mobile app hits `https://righthuman.in/api/...` fine.
   Submit the sitemap in Google Search Console.
