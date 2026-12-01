import type { Metadata } from 'next';
import { ContentPage } from '@/components/content/ContentPage';
import { buildMetadata } from '@/lib/seo';

/** Old URL /cancellationpolicy (static text from frontend/cancellationpolicy.blade.php) */
export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({ title: 'Cancellation Policy', description: 'Cancel within 7 days of ordering or within 10 days of delivery.', path: '/cancellationpolicy' });
}

export default function Page() {
  return (
    <ContentPage title="Cancellation Policy" path="/cancellationpolicy">
      <h2>For customers</h2>
      <p>Within 7 days after the order and within 10 days after the goods are delivered, if the customer wants to cancel the goods, he can do so.</p>
      <p>We provide services on 26,000 pin codes across India.</p>
    </ContentPage>
  );
}
