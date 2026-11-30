import Image from 'next/image';
import { Icon } from '@/components/icons/Icon';
import { Badge } from '@/components/ui/Badge';
import { Carousel } from '@/components/ui/Carousel';
import { Container } from '@/components/ui/Container';
import { Rating } from '@/components/ui/Rating';
import { SectionHeader } from '@/components/ui/SectionHeader';
import type { Testimonial } from '@/types/content';

export function SuccessStories({ stories }: { stories: Testimonial[] }) {
  return (
    <section aria-labelledby="stories-heading" className="py-10 md:py-14">
      <Container>
        <SectionHeader id="stories-heading" eyebrow="Success stories" title="Small businesses, started with Right Human" />
        <Carousel label="Customer success stories" slideClassName="w-[85%] sm:w-[48%] lg:w-[32%]" showDots>
          {stories.map((story) => (
            <figure key={story.id} className="flex h-full flex-col rounded-2xl border border-slate-200/70 bg-white p-5 shadow-card">
              <div className="flex items-center gap-3">
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full bg-surface">
                  <Image src={story.image} alt={`Photo of ${story.name}`} fill sizes="56px" className="object-cover" />
                </div>
                <figcaption className="min-w-0">
                  <span className="block truncate font-bold text-ink">{story.name}</span>
                  <span className="flex items-center gap-1 text-caption text-slate-500">
                    <Icon name="map-pin" size={12} /> {story.city}
                  </span>
                </figcaption>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Badge tone="success">{story.business}</Badge>
                {story.verified ? (
                  <Badge tone="patented">
                    <Icon name="verified" size={12} /> Verified buyer
                  </Badge>
                ) : null}
              </div>
              <Rating value={story.rating} variant="full" className="mt-3" />
              <blockquote className="mt-3 flex-1 text-small leading-relaxed text-slate-700">“{story.quote}”</blockquote>
            </figure>
          ))}
        </Carousel>
      </Container>
    </section>
  );
}
