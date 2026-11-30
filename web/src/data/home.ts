/** Homepage content. Product rails are driven by product tags in products.ts. */
import type { BusinessTile, HeroSlide, NavLink, Step, StarterKit, TrustBadge } from '../types/content';

export const announcements: string[] = [
  'Free setup training with every machine',
  'Warranty support on all machines',
  'Order on WhatsApp: +91 80007 49595',
  'Licensing help for your new business',
];

export const heroSlides: HeroSlide[] = [
  {
    id: 'start',
    eyebrow: 'Machines · Raw material · Training',
    title: 'Start Your Own Business With Small Investment',
    description: 'Everything you need to start earning: the right machine, raw material, a setup guide and support on WhatsApp.',
    image: '/images/hero/hero-business.svg',
    imageAlt: 'Illustration of a small business owner with a filling machine and packed products',
    primaryCta: { label: 'Shop by business', href: '/products' },
    secondaryCta: { label: 'Find your business', href: '/find-your-business' },
  },
  {
    id: 'water',
    eyebrow: 'Packaged drinking water',
    title: 'Start a water bottle unit from ₹22,000',
    description: 'Filling machines, RO plants and complete combos with setup training and licensing guidance.',
    image: '/images/hero/hero-water.svg',
    imageAlt: 'Illustration of a water bottle filling line',
    primaryCta: { label: 'Explore water machines', href: '/category/packaged-drinking-water' },
  },
  {
    id: 'ice',
    eyebrow: 'Summer business',
    title: 'Ice candy & bingsu: start this season',
    description: 'Kits from ₹3,200 and commercial snowflake machines for dessert counters.',
    image: '/images/hero/hero-ice.svg',
    imageAlt: 'Illustration of ice candies and a bingsu dessert',
    primaryCta: { label: 'Explore ice businesses', href: '/category/ice-candy-ice-pop' },
  },
];

export const howItWorks: Step[] = [
  { title: 'Choose your machine', description: 'Pick a business and the machine that fits your budget.', icon: 'target' },
  { title: 'Place your order', description: 'Order on WhatsApp or the app. We confirm every detail.', icon: 'cart' },
  { title: 'Delivery & installation', description: 'Delivered across India with installation guidance.', icon: 'truck' },
  { title: 'Training & start earning', description: 'Setup video, training and support to start production.', icon: 'graduation' },
];

export const businessTiles: BusinessTile[] = [
  { category: 'packaged-drinking-water', title: 'Packaged Drinking Water', tagline: 'Pouch & bottle units' },
  { category: 'ice-candy-ice-pop', title: 'Ice Candy & Ice Pop', tagline: 'Start from home' },
  { category: 'ice-snow-bingsu', title: 'Ice Snow & Bingsu', tagline: 'Dessert counters' },
  { category: 'food-machines', title: 'Food Machines', tagline: 'Samosa, pasta & more' },
  { category: 'packaging-printing', title: 'Packaging & Printing', tagline: 'Capping & batch codes' },
  { category: 'raw-material', title: 'Raw Material', tagline: 'Flavours & essentials' },
];

export const starterKit: StarterKit = {
  eyebrow: 'Starter combo',
  title: 'Packaged Drinking Water Starter Combo',
  description: 'A ready-to-start water bottle unit: filling, capping and the support to get your first batch out.',
  productSlug: '4-nozzle-water-bottle-combo',
  image: '/images/products/water-plant.svg',
  imageAlt: 'Water bottle filling combo with bottles ready for packing',
  included: [
    '4 nozzle water bottle filling machine',
    'Fittings and connecting pipes',
    'Full setup video & training',
    'Licensing guidance',
    'Profit margin guidance',
    'WhatsApp support after purchase',
  ],
  investment: 66000,
  // PLACEHOLDER: confirm a realistic range with the team before launch.
  earningEstimate: '₹25,000 – ₹60,000 / month',
  disclaimer:
    'Illustrative estimate only, not a promise of income. Actual earnings depend on your location, demand, prices, operating costs and effort.',
};

export const trustBadges: TrustBadge[] = [
  { title: 'Warranty', description: 'Warranty support on machines', icon: 'shield' },
  { title: 'Setup Training', description: 'Full setup video & training', icon: 'graduation' },
  { title: 'Licensing Help', description: 'Guidance on registrations', icon: 'file' },
  { title: 'Pan-India Delivery', description: 'We deliver across India', icon: 'truck' },
  { title: 'Secure Payment', description: 'Safe, confirmed payments', icon: 'lock' },
];

export const guidesPromo = {
  eyebrow: 'Learn before you invest',
  title: '399+ Business Complete Guide',
  description:
    'Compare hundreds of small business ideas with the process, machines, raw material, investment and profit margin, all in one guide.',
  points: ['399+ business ideas explained', 'Investment & margin for each', 'Machine and raw material lists', 'Formula books for recipes'],
  productSlug: '399-business-complete-guide',
  image: '/images/products/guide-book.svg',
  cta: { label: 'Explore business guides', href: '/business-guides' } satisfies NavLink,
};

export const whyRightHuman: { title: string; description: string; icon: Step['icon'] }[] = [
  { title: 'Everything in one place', description: 'Machine, raw material, guide and support from one team.', icon: 'package' },
  { title: 'Made for small budgets', description: 'Businesses you can start from ₹3,200 to ₹1,05,000.', icon: 'rupee' },
  { title: 'Real human support', description: 'Talk to us on WhatsApp before and after you buy.', icon: 'headset' },
  { title: 'Clear profit guidance', description: 'Understand costing and margins before you invest.', icon: 'sparkles' },
];
