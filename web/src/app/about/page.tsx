import type { Metadata } from 'next';
import { HowItWorks } from '@/components/home/HowItWorks';
import { TrustBadges } from '@/components/home/TrustBadges';
import { Icon } from '@/components/icons/Icon';
import { Breadcrumbs } from '@/components/seo/Breadcrumbs';
import { Button } from '@/components/ui/Button';
import { Container } from '@/components/ui/Container';
import { PageHeader } from '@/components/ui/PageHeader';
import { howItWorks, trustBadges, whyRightHuman } from '@/data/home';
import { brand, whatsappLink } from '@/data/site';
import { buildMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({
    title: 'About Us',
    description: `${brand.name} helps aspiring entrepreneurs across India start a small business with low investment: machines, raw material, guides, training and support.`,
    path: '/about',
  });
}

export default function AboutPage() {
  return (
    <>
      <PageHeader title={`About ${brand.name}`} intro="We help people start their own small business with low investment, and stay with them until it runs.">
        <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: 'About Us', path: '/about' }]} />
      </PageHeader>

      <Container className="grid gap-10 py-10 md:py-14 lg:grid-cols-[1.4fr_1fr]">
        <div className="prose-content max-w-none">
          <h2>Our story</h2>
          <p>
            Placeholder: replace with Right Human’s real story. Explain why the company started, who it serves and how it
            has helped first-time business owners across India.
          </p>
          <h2>What we do</h2>
          <ul>
            <li>Supply business machines: filling machines, RO plants, ice and food machines, packaging and printing.</li>
            <li>Supply raw material: flavours, preservatives, sweeteners and pouch & bottle raw material.</li>
            <li>Share knowledge: the 399+ Business Complete Guide and formula books.</li>
            <li>Support you: setup training, warranty, licensing help, profit guidance and WhatsApp support.</li>
          </ul>
        </div>
        <aside className="h-fit rounded-3xl bg-primary-800 p-6 text-white md:p-8">
          <h2 className="text-h3 font-bold text-white">Talk to our team</h2>
          <p className="mt-2 text-small text-primary-100">Tell us your budget and city. We’ll suggest a business that fits.</p>
          <Button href={whatsappLink()} variant="white" size="lg" className="mt-5" fullWidth>
            <Icon name="whatsapp" className="text-whatsapp" /> Chat on WhatsApp
          </Button>
          <a href={`tel:${brand.concernsPhone.tel}`} className="mt-4 flex items-center justify-center gap-2 text-small font-semibold">
            <Icon name="phone" size={16} /> {brand.concernsPhone.display}
          </a>
        </aside>
      </Container>

      <section aria-labelledby="values-heading" className="bg-surface py-10 md:py-14">
        <Container>
          <h2 id="values-heading" className="text-h2 font-bold">
            What we stand for
          </h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {whyRightHuman.map((item) => (
              <li key={item.title} className="rounded-2xl bg-white p-5 shadow-card">
                <Icon name={item.icon} size={24} className="text-primary-700" />
                <h3 className="mt-3 font-bold">{item.title}</h3>
                <p className="mt-1 text-small text-slate-600">{item.description}</p>
              </li>
            ))}
          </ul>
        </Container>
      </section>
      <HowItWorks steps={howItWorks} />
      <TrustBadges badges={trustBadges} />
    </>
  );
}
