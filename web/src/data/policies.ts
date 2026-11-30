/** PLACEHOLDER policy text. Replace with the legally reviewed policies before launch. */
import type { Policy } from '../types/content';

const placeholder = 'This is placeholder text for the UI. The final policy will be added here before launch.';

export const policies: Policy[] = [
  {
    slug: 'privacy-policy',
    title: 'Privacy Policy',
    description: 'How Right Human collects, uses and protects your personal information.',
    updatedAt: '2026-11-30',
    sections: [
      { heading: 'Information we collect', body: [placeholder] },
      { heading: 'How we use your information', body: [placeholder] },
      { heading: 'Sharing and security', body: [placeholder] },
      { heading: 'Contact us', body: ['For privacy questions, contact us on WhatsApp at +91 80007 49595.'] },
    ],
  },
  {
    slug: 'terms-and-conditions',
    title: 'Terms & Conditions',
    description: 'The terms that apply when you use the Right Human website, app and services.',
    updatedAt: '2026-11-30',
    sections: [
      { heading: 'Use of the website', body: [placeholder] },
      { heading: 'Orders and pricing', body: [placeholder] },
      { heading: 'Limitation of liability', body: [placeholder] },
    ],
  },
  {
    slug: 'refund-policy',
    title: 'Refund Policy',
    description: 'When and how refunds are processed for Right Human orders.',
    updatedAt: '2026-11-30',
    sections: [
      { heading: 'Eligibility', body: [placeholder] },
      { heading: 'How to request a refund', body: [placeholder] },
      { heading: 'Refund timelines', body: [placeholder] },
    ],
  },
  {
    slug: 'shipping-policy',
    title: 'Shipping Policy',
    description: 'Delivery areas, timelines and charges for Right Human orders.',
    updatedAt: '2026-11-30',
    sections: [
      { heading: 'Delivery areas', body: [placeholder] },
      { heading: 'Delivery timelines', body: [placeholder] },
      { heading: 'Shipping charges', body: [placeholder] },
    ],
  },
  {
    slug: 'cancellation-policy',
    title: 'Cancellation Policy',
    description: 'How to cancel a Right Human order and what happens next.',
    updatedAt: '2026-11-30',
    sections: [
      { heading: 'Cancelling an order', body: [placeholder] },
      { heading: 'Cancellation charges', body: [placeholder] },
    ],
  },
];
