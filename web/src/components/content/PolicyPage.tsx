import type { Metadata } from 'next';
import Link from 'next/link';
import { Breadcrumbs } from '@/components/seo/Breadcrumbs';
import { Container } from '@/components/ui/Container';
import { PageHeader } from '@/components/ui/PageHeader';
import { policies } from '@/data/policies';
import { policyLinks } from '@/data/site';
import { formatDate } from '@/lib/format';
import { buildMetadata } from '@/lib/seo';
import type { Policy } from '@/types/content';

function getPolicy(slug: Policy['slug']): Policy {
  const policy = policies.find((p) => p.slug === slug);
  if (!policy) throw new Error(`Unknown policy: ${slug}`);
  return policy;
}

export function policyMetadata(slug: Policy['slug']): Metadata {
  const policy = getPolicy(slug);
  return buildMetadata({ title: policy.title, description: policy.description, path: `/${policy.slug}` });
}

export function PolicyPage({ slug }: { slug: Policy['slug'] }) {
  const policy = getPolicy(slug);
  return (
    <>
      <PageHeader title={policy.title} intro={policy.description}>
        <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: policy.title, path: `/${policy.slug}` }]} />
      </PageHeader>
      <Container className="grid gap-10 py-10 lg:grid-cols-[1fr_260px]">
        <article className="prose-content max-w-3xl">
          <p className="text-small text-slate-500">Last updated: {formatDate(policy.updatedAt)}</p>
          {policy.sections.map((section) => (
            <section key={section.heading}>
              <h2>{section.heading}</h2>
              {section.body.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </section>
          ))}
        </article>
        <aside aria-labelledby="policies-nav" className="lg:sticky lg:top-24 lg:self-start">
          <h2 id="policies-nav" className="text-small font-bold">
            Our policies
          </h2>
          <ul className="mt-3 space-y-1">
            {policyLinks.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  aria-current={link.href === `/${policy.slug}` ? 'page' : undefined}
                  className="block rounded-lg px-3 py-2 text-small text-slate-700 hover:bg-surface aria-[current=page]:bg-primary-50 aria-[current=page]:font-semibold aria-[current=page]:text-primary-800"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </aside>
      </Container>
    </>
  );
}
