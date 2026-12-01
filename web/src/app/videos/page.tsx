import type { Metadata } from 'next';
import { VideoRail } from '@/components/home/VideoRail';
import { PageHeader } from '@/components/ui/PageHeader';
import { getVideos } from '@/lib/catalog';
import { buildMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({ title: 'Videos', description: 'Watch Right Human machines and business kits in action.', path: '/videos' });
}

export default async function VideosPage() {
  const videos = await getVideos();
  return (
    <>
      <PageHeader title="Videos" intro="See our machines and business kits working in real setups." />
      <VideoRail videos={videos} title="All videos" limit={200} />
    </>
  );
}
