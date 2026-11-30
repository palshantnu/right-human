import type { Metadata } from 'next';
import { PostCard } from '@/components/blog/PostCard';
import { Breadcrumbs } from '@/components/seo/Breadcrumbs';
import { Container } from '@/components/ui/Container';
import { PageHeader } from '@/components/ui/PageHeader';
import { siteConfig } from '@/config/site';
import { getPosts } from '@/lib/blog';
import { buildMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({
    title: 'Blog',
    description: `News, guides and stories from ${siteConfig.name}.`,
    path: '/blog',
  });
}

export default async function BlogIndexPage() {
  const posts = await getPosts();

  return (
    <>
      <PageHeader title="Blog" intro={`News, guides and stories from ${siteConfig.name}.`}>
        <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: 'Blog', path: '/blog' }]} />
      </PageHeader>
      <Container className="py-12">
        {posts.length ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        ) : (
          <p className="text-slate-600">No posts yet. Please check back soon.</p>
        )}
      </Container>
    </>
  );
}
