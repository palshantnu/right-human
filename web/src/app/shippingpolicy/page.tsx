import type { Metadata } from 'next';
import { ContentPage } from '@/components/content/ContentPage';
import { buildMetadata } from '@/lib/seo';

/** Old URL /shippingpolicy (static text from frontend/shippingpolicy.blade.php) */
export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({ title: 'Shipping Policy', description: 'Right Human delivers all over India in 5 to 12 days, across 26,000 pin codes.', path: '/shippingpolicy' });
}

export default function Page() {
  return (
    <ContentPage title="Shipping Policy" path="/shippingpolicy">
      <h2>For customers</h2>
      <p>We get our products delivered all over India in a minimum of 5 days and a maximum of 12 days.</p>
      <p>We provide services on 26,000 pin codes across India.</p>
    </ContentPage>
  );
}
