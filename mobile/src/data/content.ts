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

/* ── Find your business quiz ─────────────────────────────────────────── */

export type QuizOption = { id: string; label: string; icon?: IconName; hint?: string };
export type QuizQuestion = { id: 'budget' | 'space' | 'interest' | 'time' | 'goal'; title: string; subtitle?: string; options: QuizOption[] };

export const quiz: QuizQuestion[] = [
  {
    id: 'budget',
    title: 'How much can you invest to start?',
    subtitle: 'Machine + raw material for the first batch',
    options: [
      { id: '10000', label: 'Under ₹10,000', icon: 'wallet-outline' },
      { id: '50000', label: '₹10,000 – ₹50,000', icon: 'wallet-outline' },
      { id: '100000', label: '₹50,000 – ₹1,00,000', icon: 'wallet-outline' },
      { id: 'any', label: 'Above ₹1,00,000', icon: 'wallet-outline' },
    ],
  },
  {
    id: 'space',
    title: 'Where will you work from?',
    options: [
      { id: 'home', label: 'From home', icon: 'home-outline' },
      { id: 'shop', label: 'Small shop', icon: 'storefront-outline' },
      { id: 'factory', label: 'Factory / godown', icon: 'business-outline' },
      { id: 'unsure', label: 'Not decided yet', icon: 'help-circle-outline' },
    ],
  },
  {
    id: 'interest',
    title: 'Which business interests you?',
    subtitle: 'Pick the closest one',
    options: [
      { id: 'water', label: 'Drinking water', icon: 'water-outline', hint: 'water' },
      { id: 'ice', label: 'Ice candy & desserts', icon: 'ice-cream-outline', hint: 'ice' },
      { id: 'food', label: 'Food & snacks', icon: 'fast-food-outline', hint: 'food' },
      { id: 'packing', label: 'Packing & printing', icon: 'print-outline', hint: 'pack' },
      { id: 'guide', label: 'Not sure, show me ideas', icon: 'bulb-outline', hint: 'guide' },
    ],
  },
  {
    id: 'time',
    title: 'How much time can you give daily?',
    options: [
      { id: 'part', label: '2–4 hours (part time)', icon: 'time-outline' },
      { id: 'full', label: 'Full day', icon: 'sunny-outline' },
    ],
  },
  {
    id: 'goal',
    title: 'What do you want most?',
    options: [
      { id: 'side', label: 'Extra income on the side', icon: 'trending-up-outline' },
      { id: 'main', label: 'My own full-time business', icon: 'rocket-outline' },
      { id: 'grow', label: 'Grow my existing business', icon: 'stats-chart-outline' },
    ],
  },
];

/** Keywords matched against product names for each interest (catalog search, no hardcoded ids). */
export const interestKeywords: Record<string, string[]> = {
  water: ['water', 'ro ', 'bottle', 'pouch', 'filling'],
  ice: ['ice', 'candy', 'kulfi', 'bingsu', 'snow', 'cream'],
  food: ['food', 'snack', 'papad', 'namkeen', 'chips', 'masala', 'noodle', 'popcorn', 'roti', 'chapati'],
  packing: ['pack', 'seal', 'print', 'label', 'sticker', 'wrap'],
  guide: ['guide', 'book', 'formula'],
};

/* ── Expert consult (talk to a business expert) ──────────────────────── */

export const consultTopics = [
  'Which business should I start?',
  'Machine price & details',
  'Licence / registration help',
  'Order status / delivery',
  'Machine setup or repair',
];
