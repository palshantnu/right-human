import type { Metadata } from 'next';
import { ContentPage } from '@/components/content/ContentPage';
import { getPages } from '@/lib/catalog';
import { buildMetadata } from '@/lib/seo';

/** Old URL /refundpolicy (FrontendController@refundpolicy) */
export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({ title: 'Refund Policy', description: 'Right Human Refund Policy.', path: '/refundpolicy' });
}

export default async function Page() {
  const pages = await getPages();
  return <ContentPage title="Refund Policy" path="/refundpolicy" html={pages.return_policy} />;
}
