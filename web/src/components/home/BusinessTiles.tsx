import Image from 'next/image';
import Link from 'next/link';
import { Icon } from '@/components/icons/Icon';
import { Container } from '@/components/ui/Container';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { formatINR } from '@/lib/format';

export type BusinessTileView = { slug: string; title: string; tagline: string; image: string; startingPrice: number | null };

export function BusinessTiles({ tiles }: { tiles: BusinessTileView[] }) {
  return (
    <section aria-labelledby="explore-heading" className="py-10 md:py-14">
      <Container>
        <SectionHeader
          id="explore-heading"
          eyebrow="Explore by business"
          title="What business do you want to start?"
          action={{ label: 'View all', href: '/products' }}
        />
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-5 lg:grid-cols-6">
          {tiles.map((tile) => (
            <li key={tile.slug}>
              <Link
                href={`/category/${tile.slug}`}
                className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-card transition-shadow hover:shadow-card-hover"
              >
                <div className="relative aspect-square bg-surface">
                  <Image src={tile.image} alt="" fill sizes="(min-width: 1024px) 16vw, (min-width: 640px) 30vw, 45vw" className="object-contain p-3 transition-transform group-hover:scale-105" />
                </div>
                <div className="flex flex-1 flex-col p-3">
                  <h3 className="text-small font-bold leading-snug text-ink">{tile.title}</h3>
                  <p className="mt-0.5 text-caption text-slate-500">{tile.tagline}</p>
                  {tile.startingPrice ? (
                    <p className="mt-auto flex items-center justify-between pt-2 text-caption font-semibold text-primary-700">
                      From {formatINR(tile.startingPrice)}
                      <Icon name="chevron-right" size={14} />
                    </p>
                  ) : null}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
