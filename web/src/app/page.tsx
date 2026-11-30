import Link from 'next/link';
import type { Metadata } from 'next';
import { PostCard } from '@/components/blog/PostCard';
import { JsonLd } from '@/components/seo/JsonLd';
import { Container } from '@/components/ui/Container';
import { siteConfig } from '@/config/site';
import { getPosts } from '@/lib/blog';
import { buildMetadata } from '@/lib/seo';
import { organizationJsonLd, websiteJsonLd } from '@/lib/structured-data';

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({
    title: `${siteConfig.name} — People first`,
    absoluteTitle: true,
    path: '/',
  });
}

const features = [
  { title: 'Built around people', text: 'Every product and service starts with the people who use it.' },
  { title: 'Trusted and transparent', text: 'Clear information, honest pricing and support you can reach.' },
  { title: 'Here to help', text: 'Questions or feedback? Our team is one message away.' },
];

export default async function HomePage() {
  // ISR: rebuilt at most every REVALIDATE_SECONDS. Empty list if the API is unavailable.
  const posts = (await getPosts()).slice(0, 3);

  return (
    <>
      <JsonLd data={[organizationJsonLd(), websiteJsonLd()]} />

      <section className="bg-gradient-to-b from-brand-50 to-white py-20 sm:py-28">
        <Container>
          <h1 className="max-w-3xl text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            {siteConfig.name}: products and services that put people first
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-slate-600">{siteConfig.description}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/about" className="rounded-md bg-brand-600 px-5 py-2.5 font-medium text-white hover:bg-brand-700">
              Learn about us
            </Link>
            <Link href="/contact" className="rounded-md border border-slate-300 px-5 py-2.5 font-medium hover:bg-slate-50">
              Contact us
            </Link>
          </div>
        </Container>
      </section>

      <section aria-labelledby="why-heading" className="py-16">
        <Container>
          <h2 id="why-heading" className="text-2xl font-bold text-slate-900">
            Why {siteConfig.name}
          </h2>
          <ul className="mt-8 grid gap-6 sm:grid-cols-3">
            {features.map((feature) => (
              <li key={feature.title} className="rounded-xl border border-slate-200 p-6">
                <h3 className="font-semibold text-slate-900">{feature.title}</h3>
                <p className="mt-2 text-sm text-slate-600">{feature.text}</p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {posts.length > 0 ? (
        <section aria-labelledby="latest-heading" className="py-16">
          <Container>
            <div className="flex items-end justify-between">
              <h2 id="latest-heading" className="text-2xl font-bold text-slate-900">
                Latest from the blog
              </h2>
              <Link href="/blog" className="text-sm font-medium text-brand-700 hover:underline">
                View all posts
              </Link>
            </div>
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {posts.map((post) => (
                <PostCard key={post.id} post={post} headingLevel="h3" />
              ))}
            </div>
          </Container>
        </section>
      ) : null}
    </>
  );
}
