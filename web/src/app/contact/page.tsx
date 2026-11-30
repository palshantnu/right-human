import type { Metadata } from 'next';
import { ContactForm } from '@/components/forms/ContactForm';
import { Breadcrumbs } from '@/components/seo/Breadcrumbs';
import { Container } from '@/components/ui/Container';
import { PageHeader } from '@/components/ui/PageHeader';
import { siteConfig } from '@/config/site';
import { buildMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({
    title: 'Contact Us',
    description: `Get in touch with ${siteConfig.name}. Send us a message and our team will get back to you.`,
    path: '/contact',
  });
}

export default function ContactPage() {
  return (
    <>
      <PageHeader title="Contact us" intro="Questions, feedback or partnership ideas? Send us a message.">
        <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: 'Contact', path: '/contact' }]} />
      </PageHeader>
      <Container className="grid gap-12 py-12 lg:grid-cols-3">
        <section aria-labelledby="form-heading" className="lg:col-span-2">
          <h2 id="form-heading" className="mb-6 text-xl font-semibold text-slate-900">
            Send a message
          </h2>
          <ContactForm />
        </section>
        {siteConfig.contactEmail || siteConfig.contactPhone ? (
          <aside aria-labelledby="details-heading">
            <h2 id="details-heading" className="mb-4 text-xl font-semibold text-slate-900">
              Contact details
            </h2>
            <address className="space-y-2 not-italic text-slate-700">
              {siteConfig.contactEmail ? (
                <p>
                  Email: <a className="text-brand-700 underline" href={`mailto:${siteConfig.contactEmail}`}>{siteConfig.contactEmail}</a>
                </p>
              ) : null}
              {siteConfig.contactPhone ? (
                <p>
                  Phone: <a className="text-brand-700 underline" href={`tel:${siteConfig.contactPhone}`}>{siteConfig.contactPhone}</a>
                </p>
              ) : null}
            </address>
          </aside>
        ) : null}
      </Container>
    </>
  );
}
