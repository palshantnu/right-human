import Image from 'next/image';
import Link from 'next/link';
import { Icon } from '@/components/icons/Icon';
import { Container } from '@/components/ui/Container';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { asset } from '@/lib/assets';
import type { Section } from '@/types/catalog';

/** Explore by business: real sections from the admin (manage_sections) */
export function BusinessTiles({ sections }: { sections: Section[] }) {
  if (!sections.length) return null;
  return (
    <section aria-labelledby="explore-heading" className="py-10 md:py-14">
      <Container>
        <SectionHeader id="explore-heading" eyebrow="Explore by business" title="What business do you want to start?" action={{ label: 'View all', href: '/products' }} />
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-5 lg:grid-cols-6">
          {sections.map((s) => (
            <li key={s.id}>
              <Link href={`/products/${s.slug}`} className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-card transition-shadow hover:shadow-card-hover">
                <div className="relative aspect-square bg-surface">
                  <Image src={asset('images/sections/category', s.image) ?? '/images/products/detail.svg'} alt="" fill sizes="(min-width: 1024px) 16vw, (min-width: 640px) 30vw, 45vw" className="object-contain p-3 transition-transform group-hover:scale-105" />
                </div>
                <div className="flex flex-1 items-center justify-between gap-2 p-3">
                  <h3 className="text-small font-bold capitalize leading-snug text-ink">{s.name.toLowerCase()}</h3>
                  <Icon name="chevron-right" size={14} className="shrink-0 text-primary-700" />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
