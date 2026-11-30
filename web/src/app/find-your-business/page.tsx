import type { Metadata } from 'next';
import { Icon } from '@/components/icons/Icon';
import { Breadcrumbs } from '@/components/seo/Breadcrumbs';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Container } from '@/components/ui/Container';
import { PageHeader } from '@/components/ui/PageHeader';
import { whatsappLink } from '@/data/site';
import { buildMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({
    title: 'Find Your Business',
    description: 'Answer a few questions about your budget, space and goals and find a small business that fits you.',
    path: '/find-your-business',
  });
}

const questions = [
  { title: 'What is your budget?', options: ['Under ₹10,000', '₹10,000 – ₹50,000', '₹50,000 – ₹1,00,000', 'Above ₹1,00,000'] },
  { title: 'Where will you work from?', options: ['From home', 'Small shop', 'Factory / godown', 'Not decided'] },
  { title: 'What interests you most?', options: ['Drinking water', 'Ice candy & desserts', 'Food & snacks', 'Packaging & printing'] },
];

/** Placeholder for the quiz (static UI: options are not interactive yet). */
export default function FindYourBusinessPage() {
  return (
    <>
      <PageHeader title="Find your business" intro="A quick quiz to match you with businesses that fit your budget, space and interests.">
        <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: 'Find Your Business', path: '/find-your-business' }]} />
      </PageHeader>
      <Container className="max-w-3xl py-10 md:py-14">
        <p className="mb-6 flex items-center gap-2 rounded-xl bg-accent-50 px-4 py-3 text-small font-medium text-accent-800">
          <Icon name="sparkles" size={18} /> The interactive quiz is coming soon. Preview the questions below.
        </p>
        <ol className="space-y-5">
          {questions.map((q, index) => (
            <li key={q.title}>
              <Card>
                <p className="text-caption font-bold text-primary-600">Question {index + 1} of {questions.length}</p>
                <h2 className="mt-1 text-h3 font-bold">{q.title}</h2>
                <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                  {q.options.map((option) => (
                    <li key={option} className="rounded-xl border border-slate-300 px-4 py-3 text-small font-semibold text-slate-700">
                      {option}
                    </li>
                  ))}
                </ul>
              </Card>
            </li>
          ))}
        </ol>
        <div className="mt-8 rounded-3xl bg-primary-800 p-6 text-center text-white md:p-8">
          <h2 className="text-h2 font-bold text-white">Want a suggestion right now?</h2>
          <p className="mt-2 text-small text-primary-100">Send us your budget and city on WhatsApp. Our team will recommend a business.</p>
          <Button href={whatsappLink('Hi Right Human, help me find a business. My budget is: ___ and my city is: ___')} variant="white" size="lg" className="mt-5">
            <Icon name="whatsapp" className="text-whatsapp" /> Get a recommendation
          </Button>
        </div>
      </Container>
    </>
  );
}
