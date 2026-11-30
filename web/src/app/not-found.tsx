import type { Metadata } from 'next';
import Link from 'next/link';
import { Container } from '@/components/ui/Container';
import { robotsFor } from '@/lib/seo';

// Rendered with HTTP 404 for unknown URLs and for notFound() calls.
export const metadata: Metadata = {
  title: 'Page not found',
  robots: robotsFor(true),
};

export default function NotFound() {
  return (
    <Container className="max-w-xl py-24 text-center">
      <p className="text-sm font-semibold text-brand-700">404</p>
      <h1 className="mt-2 text-3xl font-bold text-slate-900">Page not found</h1>
      <p className="mt-4 text-slate-600">The page you are looking for doesn&apos;t exist or has moved.</p>
      <Link href="/" className="mt-8 inline-block rounded-md bg-brand-600 px-5 py-2.5 font-medium text-white hover:bg-brand-700">
        Go to the homepage
      </Link>
    </Container>
  );
}
