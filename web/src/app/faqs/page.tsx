import type { Metadata } from 'next';
import { Breadcrumbs } from '@/components/seo/Breadcrumbs';
import { JsonLd } from '@/components/seo/JsonLd';
import { Accordion } from '@/components/ui/Accordion';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { PageHeader } from '@/components/ui/PageHeader';
import { faqTopics, faqs } from '@/data/faqs';
import { whatsappLink } from '@/data/site';
import { buildMetadata } from '@/lib/seo';
import { faqJsonLd } from '@/lib/structured-data';
import type { Faq } from '@/types/content';

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({
    title: 'FAQs',
    description: 'Answers to common questions about Right Human machines, training, warranty, licensing, orders, delivery and payments.',
    path: '/faqs',
  });
}

export default function FaqsPage() {
  const topics = Object.keys(faqTopics) as Faq['topic'][];
  return (
    <>
      <JsonLd data={faqJsonLd(faqs)} />
      <PageHeader title="Frequently asked questions" intro="Everything you need to know before you start your business with Right Human.">
        <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: 'FAQs', path: '/faqs' }]} />
      </PageHeader>
      <Container className="max-w-3xl space-y-10 py-10 md:py-14">
        {topics.map((topic) => {
          const items = faqs.filter((f) => f.topic === topic);
          if (!items.length) return null;
          return (
            <section key={topic} aria-labelledby={`faq-${topic}`}>
              <h2 id={`faq-${topic}`} className="mb-4 text-h3 font-bold">
                {faqTopics[topic]}
              </h2>
              <Accordion items={items.map((f) => ({ title: f.question, content: <p>{f.answer}</p> }))} />
            </section>
          );
        })}
        <div className="rounded-2xl bg-surface p-6 text-center">
          <h2 className="text-h3 font-bold">Didn’t find your answer?</h2>
          <p className="mt-1 text-small text-slate-600">Ask us directly. We usually reply quickly on WhatsApp.</p>
          <Button href={whatsappLink()} variant="whatsapp" className="mt-4">
            Ask on WhatsApp
          </Button>
        </div>
      </Container>
    </>
  );
}
