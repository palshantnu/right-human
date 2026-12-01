import Link from 'next/link';
import { Container } from '@/components/ui/Container';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { youtubeEmbed } from '@/lib/assets';
import { productHref } from '@/lib/catalog';
import type { GalleryVideo } from '@/types/catalog';

/** Product videos (add_to_gallery) — lazy YouTube embeds */
export function VideoRail({ videos, title = 'See the machines in action', limit = 8 }: { videos: GalleryVideo[]; title?: string; limit?: number }) {
  const list = videos.filter((v) => youtubeEmbed(v.video)).slice(0, limit);
  if (!list.length) return null;
  return (
    <section aria-labelledby="videos-heading" className="py-10 md:py-14">
      <Container>
        <SectionHeader id="videos-heading" eyebrow="Videos" title={title} action={{ label: 'All videos', href: '/videos' }} />
        <ul className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 md:mx-0 md:grid md:grid-cols-4 md:px-0">
          {list.map((v) => (
            <li key={v.id} className="w-[62%] shrink-0 snap-start sm:w-[40%] md:w-auto">
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
                <div className="relative aspect-[9/16] bg-ink">
                  <iframe src={youtubeEmbed(v.video) ?? undefined} title={v.title || v.product_name} loading="lazy" allow="encrypted-media; picture-in-picture" allowFullScreen className="absolute inset-0 h-full w-full" />
                </div>
                <div className="p-3">
                  {v.variant_id ? (
                    <Link href={productHref(v.variant_id)} className="line-clamp-2 text-small font-semibold text-ink hover:text-primary-700">
                      {v.product_name}
                    </Link>
                  ) : (
                    <p className="line-clamp-2 text-small font-semibold text-ink">{v.product_name}</p>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
