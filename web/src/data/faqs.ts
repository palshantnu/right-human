/** FAQ content. Answers are placeholders where marked: confirm with the team before launch. */
import type { Faq } from '../types/content';

export const faqs: Faq[] = [
  {
    topic: 'general',
    question: 'What does Right Human do?',
    answer:
      'Right Human helps you start a small business with low investment. We supply business machines and raw material, share step-by-step guides, and support you with setup training and WhatsApp help.',
  },
  {
    topic: 'general',
    question: 'I am new to business. Which business should I start?',
    answer:
      'Start with your budget, available space and local demand. Our 399+ Business Complete Guide compares ideas, and you can also message us on WhatsApp for a recommendation.',
  },
  {
    topic: 'training',
    question: 'Do you provide setup training?',
    answer: 'Yes. Machines come with a full setup video and training over call or WhatsApp so you can start production confidently.',
  },
  {
    topic: 'machines',
    question: 'Is there a warranty on machines?',
    answer: 'Yes, machines come with warranty support. The warranty period depends on the machine and is mentioned on the invoice. (Confirm details per product.)',
  },
  {
    topic: 'machines',
    question: 'Do you help with licences for a packaged drinking water business?',
    answer: 'We guide you on the licences and registrations commonly needed for your business. Requirements vary by state, so please check with your local authority as well.',
  },
  {
    topic: 'orders',
    question: 'How do I place an order?',
    answer: 'You can order directly on WhatsApp at +91 80007 49595, or through the Right Human Android app. Online checkout on this website is coming soon.',
  },
  {
    topic: 'orders',
    question: 'Do you deliver across India?',
    answer: 'Yes, we deliver across India. Delivery time depends on your location and the product; our team shares the timeline when you order.',
  },
  {
    topic: 'payments',
    question: 'Which payment methods do you accept?',
    answer: 'Our team will share the available payment options when you place the order. (Placeholder: confirm payment methods.)',
  },
];

/** A few general questions shown on every product page. */
export const productFaqs: Faq[] = faqs.filter((f) => ['training', 'machines', 'orders'].includes(f.topic)).slice(0, 4);

export const faqTopics: Record<Faq['topic'], string> = {
  general: 'Getting started',
  training: 'Training & support',
  machines: 'Machines & warranty',
  orders: 'Orders & delivery',
  payments: 'Payments',
};
