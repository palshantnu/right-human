import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Dashboard } from '@/components/shop/Dashboard';
import { Container } from '@/components/ui/Container';
import { buildMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({ title: 'My Account', description: 'Your Right Human account.', path: '/user/dashboard', noIndex: true });
}

/** Old URL /user/dashboard */
export default function DashboardPage() {
  return (
    <Container className="py-8 md:py-12">
      <Suspense fallback={null}>
        <Dashboard />
      </Suspense>
    </Container>
  );
}
