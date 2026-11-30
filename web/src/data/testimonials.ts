/**
 * SAMPLE CONTENT for the UI. Replace with real customer stories (with their consent)
 * before launch. Keep `verified: false` until a story is checked: the "Verified buyer"
 * label renders only for verified stories, so invented quotes are never presented as verified.
 */
import type { Testimonial } from '../types/content';

export const testimonials: Testimonial[] = [
  {
    id: 't1',
    name: 'Sample Customer',
    city: 'Jaipur, Rajasthan',
    business: 'Packaged drinking water',
    quote: 'The setup video and WhatsApp support made it easy to start. We were filling bottles within the first week.',
    rating: 5,
    verified: false,
    image: '/images/people/avatar-1.svg',
  },
  {
    id: 't2',
    name: 'Sample Customer',
    city: 'Indore, Madhya Pradesh',
    business: 'Ice candy from home',
    quote: 'I started with the ice candy kit in summer. The formula book helped me get the taste and costing right.',
    rating: 5,
    verified: false,
    image: '/images/people/avatar-2.svg',
  },
  {
    id: 't3',
    name: 'Sample Customer',
    city: 'Patna, Bihar',
    business: 'Bingsu dessert counter',
    quote: 'The team explained the machine on a video call and answered every question before I paid.',
    rating: 4,
    verified: false,
    image: '/images/people/avatar-3.svg',
  },
  {
    id: 't4',
    name: 'Sample Customer',
    city: 'Nashik, Maharashtra',
    business: 'Pouch water unit',
    quote: 'Good machine for the price. Licensing guidance saved me a lot of running around.',
    rating: 4,
    verified: false,
    image: '/images/people/avatar-4.svg',
  },
  {
    id: 't5',
    name: 'Sample Customer',
    city: 'Surat, Gujarat',
    business: 'Batch code printing',
    quote: 'The handheld printer works on pouches and boxes. Delivery was on time and well packed.',
    rating: 5,
    verified: false,
    image: '/images/people/avatar-5.svg',
  },
];
