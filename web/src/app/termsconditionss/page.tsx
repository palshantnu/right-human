import type { Metadata } from 'next';
import { ContentPage } from '@/components/content/ContentPage';
import { getPages } from '@/lib/catalog';
import { buildMetadata } from '@/lib/seo';

/** Old URL /termsconditionss (FrontendController@termsconditionss) */
export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({ title: 'Terms & Conditions', description: 'Right Human Terms & Conditions.', path: '/termsconditionss' });
}

export default async function Page() {
  const pages = await getPages();
  return <ContentPage title="Terms & Conditions" path="/termsconditionss" html={pages.terms} />;
}
