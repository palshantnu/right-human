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

/** 10-digit numbers from the admin panel get India's 91 prefix (old site: phone=91{number}). */
export function normalizeWhatsApp(number?: string | null): string {
  const digits = String(number ?? '').replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  return digits.length >= 11 ? digits : WHATSAPP_NUMBER;
}

/**
 * WhatsApp chat link in the old site's format (api.whatsapp.com/send?phone=..&text=..).
 * `number` is the admin "Manage Whatsapp" number (getWhatsAppNumber); falls back to the brand number.
 */
export function whatsappLink(message = 'Hi Right Human, I want to start a business. Please share details.', number?: string | null) {
  return `https://api.whatsapp.com/send?phone=${normalizeWhatsApp(number)}&text=${encodeURIComponent(message)}`;
}

export const primaryNav: NavLink[] = [
  { label: 'Home', href: '/' },
  { label: 'All Products', href: '/products' },
  { label: 'Business Guides', href: '/business-guides' },
  { label: 'Find Your Business', href: '/find-your-business' },
];

export const usefulLinks: NavLink[] = [
  { label: 'About Us', href: '/about-us' },
  { label: 'Contact Us', href: '/contact-us' },
  { label: 'FAQs', href: '/f-a-q-s' },
  { label: 'Videos', href: '/videos' },
  { label: 'Business Guides', href: '/business-guides' },
  { label: 'Your Account', href: '/user/dashboard' },
  { label: 'Your Orders', href: '/user/dashboard?tab=orders' },
  { label: 'Your Wishlist', href: '/wishlist' },
];

/** Same URLs as the old Laravel site (they rank on Google). */
export const policyLinks: NavLink[] = [
  { label: 'Privacy Policy', href: '/privacypolicy' },
  { label: 'Terms & Conditions', href: '/termsconditionss' },
  { label: 'Refund Policy', href: '/refundpolicy' },
  { label: 'Shipping Policy', href: '/shippingpolicy' },
  { label: 'Cancellation Policy', href: '/cancellationpolicy' },
  { label: 'Delete Account', href: '/userdeleteview' },
];
