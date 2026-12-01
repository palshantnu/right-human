import Image from 'next/image';
import Link from 'next/link';
import { Carousel } from '@/components/ui/Carousel';
import { Container } from '@/components/ui/Container';
import { asset, siteLink } from '@/lib/assets';
import { brand } from '@/data/site';

/** Admin-managed home sliders (website_sliders, shown on website). The page h1 sits visually hidden above. */
export function SliderBanners({ sliders }: { sliders: { id: number; image: string; link: string | null }[] }) {
  return (
    <section aria-label="Offers" className="pt-4 md:pt-6">
      <h1 className="sr-only">{brand.name}: start your own business with small investment</h1>
      <Container>
        <Carousel label="Offers" autoPlay={5000} showDots gapClassName="gap-3">
          {sliders.map((s, i) => {
            const img = (
              <span className="relative block aspect-[16/7] overflow-hidden rounded-2xl bg-surface md:aspect-[16/5]">
                <Image src={asset('images/sliders', s.image) ?? ''} alt={`${brand.name} offer ${i + 1}`} fill priority={i === 0} sizes="(min-width: 1280px) 1216px, 100vw" className="object-cover" />
              </span>
            );
            const href = siteLink(s.link);
            return href ? (
              <Link key={s.id} href={href}>
                {img}
              </Link>
            ) : (
              <div key={s.id}>{img}</div>
            );
          })}
        </Carousel>
      </Container>
    </section>
  );
}
