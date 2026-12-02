/**
 * Right Human's own app content: brand contacts, home sections, the "Find your business" quiz
 * and expert-consult options. Catalog, prices and policies come from the API.
 */
import type { ComponentProps } from 'react';
import type { Ionicons } from '@react-native-vector-icons/ionicons/static';

type IconName = ComponentProps<typeof Ionicons>['name'];

const WHATSAPP_NUMBER = '918000749595';

export const brand = {
  name: 'Right Human',
  tagline: 'Start your own business with small investment',
  phone: { display: '+91 910-329-6262', tel: '+919103296262' },
  whatsapp: { display: '+91 80007 49595', number: WHATSAPP_NUMBER },
};

export function whatsappLink(message = 'Hi Right Human, I want to start a business. Please share details.') {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

/** The old app's home shows the sub-categories of the "Machine" section category. */
export const HOME_SECTION_CATEGORY = 'Machine';

export const announcements = [
  'Free setup training with every machine',
  'Warranty support on all machines',
  'Pan-India delivery',
  'Licensing help for your new business',
];

export const howItWorks: { title: string; text: string; icon: IconName }[] = [
  { title: 'Find your business', text: 'Take the 1-minute quiz or browse by business.', icon: 'compass-outline' },
  { title: 'Talk to an expert', text: 'Free call or WhatsApp before you buy.', icon: 'chatbubbles-outline' },
  { title: 'Order & delivery', text: 'COD, advance or full payment. Delivered across India.', icon: 'cube-outline' },
  { title: 'Training & earning', text: 'Setup video, training and support to start production.', icon: 'school-outline' },
];

export const trustBadges: { title: string; icon: IconName }[] = [
  { title: 'Warranty support', icon: 'shield-checkmark-outline' },
  { title: 'Setup training', icon: 'school-outline' },
  { title: 'Licensing help', icon: 'document-text-outline' },
  { title: 'Pan-India delivery', icon: 'car-outline' },
  { title: 'Secure payment', icon: 'lock-closed-outline' },
];

export const homeFaqs = [
  { q: 'Do I need experience to start?', a: 'No. Every machine comes with a setup video and training, and our team helps you on WhatsApp after you buy.' },
  { q: 'Can I pay cash on delivery?', a: 'Yes, on eligible products. Many machines can also be booked with a small advance and the rest paid on delivery.' },
  { q: 'Do you deliver to my city?', a: 'We deliver across India. Delivery time is shown on each product.' },
  { q: 'Will you help with licences?', a: 'Yes. We guide you on the registrations your business needs.' },
];

/* ── Expert consult (talk to a business expert) ──────────────────────── */

export const consultTopics = [
  'Which business should I start?',
  'Machine price & details',
  'Licence / registration help',
  'Order status / delivery',
  'Machine setup or repair',
];

/* ── Videos tab (old app ShortVideo: same files from righthuman.in/public/videos) ── */

export const reels = [
  { id: 'videohuman1', file: 'videos/videohuman1.mp4' },
  { id: 'videohuman2', file: 'videos/videohuman2.mp4' },
];
