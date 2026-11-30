import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Breadcrumbs } from '@/components/seo/Breadcrumbs';
import { JsonLd } from '@/components/seo/JsonLd';
import { AppImage } from '@/components/ui/AppImage';
import { Container } from '@/components/ui/Container';
import { storageUrl } from '@/lib/api';
import { getPost, getPosts } from '@/lib/blog';
import { formatDate } from '@/lib/format';
import { buildMetadata } from '@/lib/seo';
import { articleJsonLd } from '@/lib/structured-data';

type Props = { params: Promise<{ slug: string }> };

/**
 * ISR: posts known at build time are pre-rendered; new slugs render on first request
 * (dynamicParams) and are cached. Data refreshes every REVALIDATE_SECONDS (see lib/api.ts).
 */
export const dynamicParams = true;

export async function generateStaticParams() {
  const posts = await getPosts();
  return posts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) return buildMetadata({ title: 'Post not found', path: `/blog/${slug}`, noIndex: true });

  const image = storageUrl(post.image);
  return buildMetadata({
    title: post.meta_title || post.title,
    description: post.meta_description || post.excerpt || undefined,
    path: `/blog/${post.slug}`,
    type: 'article',
    publishedTime: post.published_at ?? undefined,
    modifiedTime: post.updated_at ?? undefined,
    images: image ? [{ url: image, alt: post.image_alt || post.title }] : undefined,
  });
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();

  const imageUrl = storageUrl(post.image);
  const date = formatDate(post.published_at ?? post.created_at);

  return (
    <article>
      <JsonLd data={articleJsonLd(post, imageUrl)} />
      <header className="border-b border-slate-200 bg-slate-50 py-12">
        <Container className="max-w-3xl">
          <Breadcrumbs
            items={[
              { name: 'Home', path: '/' },
              { name: 'Blog', path: '/blog' },
              { name: post.title, path: `/blog/${post.slug}` },
            ]}
          />
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">{post.title}</h1>
          {date ? (
            <p className="mt-3 text-sm text-slate-500">
              <time dateTime={post.published_at ?? post.created_at ?? undefined}>{date}</time>
              {post.author_name ? ` · ${post.author_name}` : null}
            </p>
          ) : null}
        </Container>
      </header>

      <Container className="max-w-3xl py-10">
        {post.image ? (
          <div className="relative mb-8 aspect-[16/9] overflow-hidden rounded-xl bg-slate-100">
            <AppImage
              src={post.image}
              alt={post.image_alt || post.title}
              fill
              priority
              sizes="(min-width: 768px) 768px, 100vw"
              className="object-cover"
            />
          </div>
        ) : null}
        {/* Content is HTML authored by admins in the CMS (trusted source). */}
        <div className="prose-content" dangerouslySetInnerHTML={{ __html: post.content ?? '' }} />
      </Container>
    </article>
  );
}
