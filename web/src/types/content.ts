import type { CategorySlug } from './catalog';

export type NavLink = { label: string; href: string };

export type Testimonial = {
  id: string;
  name: string;
  city: string;
  business: string;
  quote: string;
  rating: number;
  /** Show the "Verified buyer" label ONLY for real, checked customers. */
  verified: boolean;
  image: string;
};

export type Faq = {
  question: string;
  answer: string;
  topic: 'general' | 'orders' | 'machines' | 'training' | 'payments';
};

export type IconName =
  | 'shield' | 'graduation' | 'file' | 'truck' | 'lock' | 'whatsapp' | 'cart' | 'package'
  | 'sparkles' | 'rupee' | 'wrench' | 'headset' | 'check' | 'book' | 'droplet' | 'snowflake'
  | 'chef' | 'printer' | 'flask' | 'target' | 'star' | 'phone' | 'smartphone' | 'home' | 'grid' | 'user';

export type HeroSlide = {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  primaryCta: NavLink;
  secondaryCta?: NavLink;
};

export type Step = { title: string; description: string; icon: IconName };

export type TrustBadge = { title: string; description: string; icon: IconName };

export type BusinessTile = { category: CategorySlug; title: string; tagline: string };

export type StarterKit = {
  eyebrow: string;
  title: string;
  description: string;
  productSlug: string;
  image: string;
  imageAlt: string;
  included: string[];
  investment: number;
  earningEstimate: string;
  disclaimer: string;
};

export type Policy = {
  slug: 'privacy-policy' | 'terms-and-conditions' | 'refund-policy' | 'shipping-policy' | 'cancellation-policy';
  title: string;
  description: string;
  updatedAt: string;
  sections: { heading: string; body: string[] }[];
};
