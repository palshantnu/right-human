import Link from 'next/link';
import { AppImage } from '@/components/ui/AppImage';
import { formatDate } from '@/lib/format';
import type { Post } from '@/types/blog';

/** Card used in lists. Uses <h2>/<h3> depending on where the list sits in the page outline. */
export function PostCard({ post, headingLevel = 'h2' }: { post: Post; headingLevel?: 'h2' | 'h3' }) {
  const Heading = headingLevel;
  const date = formatDate(post.published_at ?? post.created_at);
  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      {post.image ? (
        <div className="relative aspect-[16/9] bg-slate-100">
          <AppImage
            src={post.image}
            alt={post.image_alt || post.title}
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover"
          />
        </div>
      ) : null}
      <div className="flex flex-1 flex-col p-5">
        {date ? (
          <time dateTime={post.published_at ?? post.created_at ?? undefined} className="text-xs text-slate-500">
            {date}
          </time>
        ) : null}
        <Heading className="mt-1 text-lg font-semibold text-slate-900">
          <Link href={`/blog/${post.slug}`} className="hover:text-brand-700">
            {post.title}
          </Link>
        </Heading>
        {post.excerpt ? <p className="mt-2 line-clamp-3 text-sm text-slate-600">{post.excerpt}</p> : null}
      </div>
    </article>
  );
}
