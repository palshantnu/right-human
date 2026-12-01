import type { Metadata } from 'next';
import { ContentPage } from '@/components/content/ContentPage';
import { getPages } from '@/lib/catalog';
import { buildMetadata } from '@/lib/seo';

/** Old URL /privacypolicy (FrontendController@privacypolicy) */
export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({ title: 'Privacy Policy', description: 'Right Human Privacy Policy.', path: '/privacypolicy' });
}

export default async function Page() {
  const pages = await getPages();
  return <ContentPage title="Privacy Policy" path="/privacypolicy" html={pages.privacy_policy} />;
}
