# Right Human: website design notes

Static UI for righthuman.in (Next.js App Router, TypeScript, Tailwind v4). No API calls, auth or cart logic yet.

## 1. Reference study

**Design reference: manmatters.com** (homepage, a product page `/dp/…`, a category page `/shop/…`).
These were studied as a structural reference: section order, card anatomy, page patterns. No screenshot tool
was available while building, so colours, type and spacing below are our own decisions. Nothing from that
site is used: no logo, name, copy, images, icons or palette.

What we adopted (patterns only):

| Pattern on the reference | Right Human version |
| --- | --- |
| Thin announcement bar above a clean white header with search / profile / cart icons | `AnnouncementBar` (rotating messages) + sticky `Header` |
| "Choose product" nav group + "All products" + a highlighted quiz link ("Take hair test") | "Shop by Business" dropdown + All Products + Business Guides + highlighted **Find Your Business** pill |
| Full-width hero banner carousel | `HeroCarousel` (scroll-snap, autoplay, dots) |
| Step indicator strip (Book → Confirmed → …) with trust chips | **How it works** 4-step strip |
| "Explore by concerns" image tiles | **Explore by Business** tiles (+ "From ₹X") |
| Product cards: image well, % OFF badge, title, rating, price + struck MRP, "ADD" button | `ProductCard` (same anatomy, our styling) |
| Customer stories row: photo, name, verified label, stars, quote | `SuccessStories` carousel |
| FAQ block on home and product pages | Native `<details>` `Accordion` + FAQPage JSON-LD |
| Product page: breadcrumb, gallery, price/MRP/% off + "incl. of all taxes", icon highlight row, Details tabs, recommended products, FAQs | `/product/[slug]` with gallery, `PriceTag`, highlights, `ServiceBadges`, `Tabs` (Description / Specs / In the box), FAQs, related rail |
| Category page: round category chips, banner, product grid with ADD | `/category/[slug]` with banner, `CategoryChips`, sortable grid |
| Footer: logo + app store badges, category / company / policy links, socials | `Footer` with own Play Store button, 4 link groups, contact numbers |

Added for Right Human's audience (mobile-first, first-time entrepreneurs): sticky mobile **bottom nav**,
sticky **product CTA bar** (Add to cart / Buy now / WhatsApp), floating **WhatsApp** button, starter-kit block
with investment and an earning estimate (with disclaimer), and an app + WhatsApp banner.

**Content reference: righthuman.in.** Categories, product names, prices, discounts, contact numbers,
the app link and policy page names were taken from it. Its design was not used.

## 2. Design tokens (`src/app/globals.css`, Tailwind v4 `@theme`)

**Colour**

| Token | Value | Use |
| --- | --- | --- |
| `primary-50…900` | `#eef8f4` … `#0a3b2f` (700 = `#0f5a46`) | Deep green: trust, growth. Headings accents, primary buttons, footer |
| `accent-50…800` | `#fff7ed` … `#9a3412` (700 = `#c2410c`) | Saffron / burnt orange: offers, discount badges, main CTAs ("Buy now") |
| `slate-*` | Tailwind default | Neutral text, borders |
| `surface` / `surface-strong` | `#f5f8f6` / `#e9f0ec` | Light backgrounds behind products and alternating sections |
| `ink` | `#10231c` | Headings |
| `whatsapp` | `#075e54` | WhatsApp buttons (white text passes WCAG AA) |
| `star` | `#e8a400` | Rating stars |

Contrast: white on `primary-700` and on `accent-700` both pass AA for normal text. `accent-500/600` are never used behind text.

**Type**: Plus Jakarta Sans (via `next/font`, `--font-brand`).

| Token | Size / line height | Use |
| --- | --- | --- |
| `text-display` | 40 / 1.12 | Desktop hero |
| `text-h1` | 32 / 1.18 | Page titles (desktop), mobile hero |
| `text-h2` | 24 / 1.25 | Section titles, mobile page titles |
| `text-h3` | 18 / 1.35 | Card titles |
| `text-body` | 16 / 1.6 | Body |
| `text-small` | 14 / 1.5 | Secondary text, buttons |
| `text-caption` | 12 / 1.4 | Labels, badges |

**Shape and elevation**: cards `rounded-2xl` (16px), buttons/inputs `rounded-xl` (12px), large blocks `rounded-3xl`.
`shadow-card`, `shadow-card-hover`, `shadow-bar` (bottom bars). Global `:focus-visible` ring in primary-600.

## 3. Components

- `components/ui`: `Button` (primary / accent / outline / ghost / whatsapp / white; renders a Link or `<a>` with `href`), `Badge`, `Card`,
  `ProductCard`, `SectionHeader`, `Carousel` (scroll-snap, arrows, dots, autoplay that respects reduced motion),
  `Accordion` (native `<details>`), `Rating` (compact / 5-star), `PriceTag`, `Tabs` (WAI-ARIA, keyboard), `Drawer`
  (focus trap, Escape), `Container`, `PageHeader`, `cn`.
- `components/icons/Icon.tsx`: our own line-icon set (no third-party icon pack).
- `components/brand`: `Logo` / `LogoMark` (own mark), `PlayStoreButton` (own design, not the official badge art).
- `components/layout`: `AnnouncementBar`, `Header`, `ShopMenu`, `MobileMenu`, `BottomNav`, `FloatingWhatsApp`, `Footer`.
- `components/home`: one component per homepage section.
- `components/product`: `ProductGallery`, `ProductActions` / `StickyCtaBar`, `ServiceBadges`, `SpecsTable`.
- `components/catalog`: `CategoryChips`, `SortableProductGrid`.
- `components/content/PolicyPage.tsx`, `components/seo` (`JsonLd`, `Breadcrumbs`).

## 4. Data

Catalog, prices, sliders, categories, FAQs and policy text now come from the database through the API
(`/api/web/*`, read by `src/lib/catalog.ts`). `src/data/` keeps only design content (how-it-works steps,
trust badges, hero fallback). The paragraph below describes the original static phase.

All content lived in `src/data/` (`site.ts`, `categories.ts`, `products.ts`, `testimonials.ts`, `faqs.ts`,
`home.ts`, `policies.ts`), typed by `src/types/catalog.ts` and `src/types/content.ts`. Pages read catalog data
only through **`src/lib/catalog.ts`**, so moving to the API means changing that one file.

Images are local placeholder SVGs in `public/images/` (`products/`, `categories/`, `hero/`, `people/`, `app/`).
Replace them with real photos at the same paths, or point `images[].src` at new files.

## 5. URLs: same as the old site

The site keeps the old Laravel URLs, so Google rankings, shared links and app/notification links keep working
without redirects:

| Page | URL |
| --- | --- |
| Product (variant) | `/product/show/{id}` · `/product/show/{id}/{staffId}` (staff referral; canonical is `/product/show/{id}`) |
| Old colour/attribute links | `/product/show/color/{id}/…`, `/product/show/attribute/{id}/…` → redirect to `/product/show/{id}` |
| Product lists | `/products/{today-deal \| featured \| best \| new-arrival \| section-slug}` |
| Category | `/category/{cat_slug}` |
| Cart / wishlist / checkout | `/cart`, `/wishlist`, `/product/checkout`, `/product/Directcheckout/{product_id}`, `/product/order/success/{id}` |
| Account | `/user/login`, `/user/dashboard`, `/user/createmember`, `/userdeleteview` |
| Content | `/about-us`, `/contact-us`, `/f-a-q-s`, `/terms-and-conditions`, `/privacy-policy`, `/return-policy`, `/videos` |
| Policies | `/privacypolicy`, `/termsconditionss`, `/refundpolicy`, `/shippingpolicy`, `/cancellationpolicy` |
| New pages | `/products` (all products + search), `/business-guides`, `/find-your-business` |

Short aliases (`/about`, `/contact`, `/faqs`, `/login`, `/account`) 301 to the old URLs (`src/config/redirects.ts`).

## 6. SEO

- Every page is statically generated; `generateStaticParams` covers all products and categories (`dynamicParams = false`).
- `generateMetadata` on every page through `buildMetadata()`: canonical URL, OG/Twitter tags, and the robots switch.
- JSON-LD: Organization + WebSite (home), Product + Offer (product pages), BreadcrumbList, FAQPage (home, product pages, /faqs), ItemList (listings).
- `sitemap.ts`: static pages, policies, all categories and products (with image). Cart, login and account are `noindex` and left out.
- `ALLOW_INDEXING` behaviour is unchanged (staging = noindex everywhere).

## 7. Placeholders to replace before launch

- **Ratings and review counts** in `products.ts` are samples. They are left out of Product JSON-LD on purpose; don't show them publicly until they come from real reviews.
- **Testimonials** are samples (`verified: false`, so no "Verified buyer" label shows). Replace them with real stories, collected with consent.
- **Starter kit earning estimate** (`home.ts`): confirm a realistic range with the team. The disclaimer must stay.
- **Specs** marked "Confirm with team", every "In the box" list, the pasta machine's price, and the warranty and payment wording in FAQs.
- **MRPs** were derived from the old site's discount % and rounded; confirm against the price list.
- **Policies** (`policies.ts`) and the About story are placeholder text.
- **Social profile URLs** (`site.ts`): footer icons appear once URLs are added.
