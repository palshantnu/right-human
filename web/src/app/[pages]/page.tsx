import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ContentPage } from '@/components/content/ContentPage';
import { JsonLd } from '@/components/seo/JsonLd';
import { Accordion } from '@/components/ui/Accordion';
import { Button } from '@/components/ui/Button';
import { brand, whatsappLink } from '@/data/site';
import { getPages } from '@/lib/catalog';
import { cleanHtml } from '@/lib/html';
import { buildMetadata } from '@/lib/seo';
import { faqJsonLd } from '@/lib/structured-data';

/** Old URLs handled by FrontendController@other_details */
const PAGES = {
  'about-us': 'About Us',
  'contact-us': 'Contact Us',
  'f-a-q-s': 'FAQs',
  'terms-and-conditions': 'Terms & Conditions',
  'privacy-policy': 'Privacy Policy',
  'return-policy': 'Return Policy',
} as const;
type Slug = keyof typeof PAGES;
type Props = { params: Promise<{ pages: string }> };

export const dynamicParams = false;
export function generateStaticParams() {
  return Object.keys(PAGES).map((pages) => ({ pages }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slug = (await params).pages as Slug;
  if (!(slug in PAGES)) return {};
  return buildMetadata({ title: PAGES[slug], description: `${PAGES[slug]} – ${brand.name}.`, path: `/${slug}` });
}

export default async function OtherPage({ params }: Props) {
  const slug = (await params).pages as Slug;
  if (!(slug in PAGES)) notFound();
  const pages = await getPages();
  const title = PAGES[slug];
  const path = `/${slug}`;

  if (slug === 'f-a-q-s') {
    return (
      <ContentPage title={title} path={path}>
        <JsonLd data={faqJsonLd(pages.faqs)} />
        <div className="not-prose">
          <Accordion items={pages.faqs.map((f) => ({ id: String(f.id), title: f.question, content: <div className="whitespace-pre-line" dangerouslySetInnerHTML={{ __html: cleanHtml(f.answer) }} /> }))} />
        </div>
      </ContentPage>
    );
  }
  if (slug === 'contact-us') {
    const c = pages.contact;
    return (
      <ContentPage title={title} path={path}>
        <h2>Get in touch</h2>
        {c.phone ? <p>Phone: <a href={`tel:${c.phone.replace(/[^0-9+]/g, '')}`}>{c.phone}</a></p> : null}
        {c.email ? <p>Email: <a href={`mailto:${c.email}`}>{c.email}</a></p> : null}
        {c.address ? <p className="whitespace-pre-line">{c.address}</p> : null}
        <p>For any concerns call <a href={`tel:${brand.concernsPhone.tel}`}>{brand.concernsPhone.display}</a>.</p>
        <div className="not-prose mt-6">
          <Button href={whatsappLink()} variant="whatsapp" size="lg">Chat on WhatsApp: {brand.whatsapp.display}</Button>
        </div>
      </ContentPage>
    );
  }
  const html = { 'about-us': pages.about_us, 'terms-and-conditions': pages.terms, 'privacy-policy': pages.privacy_policy, 'return-policy': pages.return_policy }[slug];
  return <ContentPage title={title} path={path} html={html} />;
}
