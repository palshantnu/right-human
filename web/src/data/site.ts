/**
 * Brand content: contact details, navigation and footer links.
 * Uses relative imports only (this file is also loaded by next.config via redirects).
 */
import type { NavLink } from '../types/content';

const WHATSAPP_NUMBER = '918000749595';

export const brand = {
  name: 'Right Human',
  tagline: 'Start your own business with small investment',
  description:
    'Right Human helps you start a small business with low investment: business machines, raw material, step-by-step guides, setup training and WhatsApp support.',
  concernsPhone: { display: '+91 910-329-6262', tel: '+919103296262' },
  whatsapp: { display: '+91 80007 49595', number: WHATSAPP_NUMBER },
  playStoreUrl: 'https://play.google.com/store/apps/details?id=com.righthumanapp',
  androidPackage: 'com.righthumanapp',
  // TODO: add real profile URLs; icons only render for non-empty URLs.
  social: [
    { name: 'Instagram', icon: 'instagram', url: '' },
    { name: 'YouTube', icon: 'youtube', url: '' },
    { name: 'Facebook', icon: 'facebook', url: '' },
  ] as const,
} as const;

/** wa.me link with an optional pre-filled message. */
export function whatsappLink(message = 'Hi Right Human, I want to start a business. Please share details.') {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export const primaryNav: NavLink[] = [
  { label: 'Home', href: '/' },
  { label: 'All Products', href: '/products' },
  { label: 'Business Guides', href: '/business-guides' },
  { label: 'Find Your Business', href: '/find-your-business' },
];

export const usefulLinks: NavLink[] = [
  { label: 'About Us', href: '/about' },
  { label: 'Contact Us', href: '/contact' },
  { label: 'FAQs', href: '/faqs' },
  { label: 'Business Guides', href: '/business-guides' },
  { label: 'Find Your Business', href: '/find-your-business' },
  { label: 'Your Account', href: '/account' },
  { label: 'Cart', href: '/cart' },
];

export const policyLinks: NavLink[] = [
  { label: 'Privacy Policy', href: '/privacy-policy' },
  { label: 'Terms & Conditions', href: '/terms-and-conditions' },
  { label: 'Refund Policy', href: '/refund-policy' },
  { label: 'Shipping Policy', href: '/shipping-policy' },
  { label: 'Cancellation Policy', href: '/cancellation-policy' },
];
