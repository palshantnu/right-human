import Link from 'next/link';
import { Icon } from '@/components/icons/Icon';
import { Accordion } from '@/components/ui/Accordion';
import { Container } from '@/components/ui/Container';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { cleanHtml } from '@/lib/html';
import type { Step } from '@/types/content';

type Props = {
  reasons: { title: string; description: string; icon: Step['icon'] }[];
  faqs: { question: string; answer: string }[];
};

export function WhyAndFaq({ reasons, faqs }: Props) {
  return (
    <section aria-labelledby="why-heading" className="bg-surface py-10 md:py-16">
      <Container className="grid gap-10 lg:grid-cols-2 lg:gap-16">
        <div>
          <SectionHeader id="why-heading" eyebrow="Why Right Human" title="Built for first-time business owners" />
          <ul className="grid gap-4 sm:grid-cols-2">
            {reasons.map((reason) => (
              <li key={reason.title} className="rounded-2xl bg-white p-5 shadow-card">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-50 text-primary-700">
                  <Icon name={reason.icon} size={22} />
                </span>
                <h3 className="mt-3 font-bold">{reason.title}</h3>
                <p className="mt-1 text-small text-slate-600">{reason.description}</p>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <SectionHeader eyebrow="FAQs" title="Questions, answered" action={{ label: 'All FAQs', href: '/f-a-q-s' }} />
          <Accordion items={faqs.map((f) => ({ title: f.question, content: <div className="whitespace-pre-line" dangerouslySetInnerHTML={{ __html: cleanHtml(f.answer) }} /> }))} defaultOpenFirst />
          <p className="mt-4 text-small text-slate-600">
            Still have questions?{' '}
            <Link href="/contact-us" className="font-semibold text-primary-700 underline underline-offset-2">
              Contact us
            </Link>
          </p>
        </div>
      </Container>
    </section>
  );
}
