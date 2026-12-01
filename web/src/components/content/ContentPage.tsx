import { Breadcrumbs } from '@/components/seo/Breadcrumbs';
import { Container } from '@/components/ui/Container';
import { PageHeader } from '@/components/ui/PageHeader';
import { policyLinks } from '@/data/site';
import { cleanHtml } from '@/lib/html';
import Link from 'next/link';
import type { ReactNode } from 'react';

/** Admin-managed content (website_contents) rendered as a readable page. */
export function ContentPage({ title, path, html, children }: { title: string; path: string; html?: string | null; children?: ReactNode }) {
  return (
    <>
      <PageHeader title={title}>
        <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: title, path }]} />
      </PageHeader>
      <Container className="grid gap-10 py-10 lg:grid-cols-[1fr_260px]">
        <article className="prose-content max-w-3xl">
          {html ? <div dangerouslySetInnerHTML={{ __html: cleanHtml(html) }} /> : null}
          {children}
        </article>
        <aside aria-labelledby="policies-nav" className="lg:sticky lg:top-24 lg:self-start">
          <h2 id="policies-nav" className="text-small font-bold">Useful links</h2>
          <ul className="mt-3 space-y-1">
            {[{ label: 'About Us', href: '/about-us' }, { label: 'Contact Us', href: '/contact-us' }, { label: 'FAQs', href: '/f-a-q-s' }, ...policyLinks].map((link) => (
              <li key={link.href}>
                <Link href={link.href} aria-current={link.href === path ? 'page' : undefined} className="block rounded-lg px-3 py-2 text-small text-slate-700 hover:bg-surface aria-[current=page]:bg-primary-50 aria-[current=page]:font-semibold aria-[current=page]:text-primary-800">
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
