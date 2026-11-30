import type { Metadata } from 'next';
import { Breadcrumbs } from '@/components/seo/Breadcrumbs';
import { Container } from '@/components/ui/Container';
import { PageHeader } from '@/components/ui/PageHeader';
import { siteConfig } from '@/config/site';
import { buildMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({
    title: 'About Us',
    description: `Learn about ${siteConfig.name}: who we are, what we do and the values behind our work.`,
    path: '/about',
  });
}

export default function AboutPage() {
  return (
    <>
      <PageHeader title={`About ${siteConfig.name}`} intro="Who we are, what we do and why we do it.">
        <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: 'About', path: '/about' }]} />
      </PageHeader>
      <Container className="prose-content max-w-3xl py-12">
        <h2>Our story</h2>
        <p>
          Placeholder content. Replace this section with the real About page copy from the existing website so the
          indexed text stays the same during the migration.
        </p>
        <h2>Our values</h2>
        <ul>
          <li>People first, in every decision.</li>
          <li>Honesty and transparency.</li>
          <li>Quality we are proud to stand behind.</li>
        </ul>
      </Container>
    </>
  );
}
