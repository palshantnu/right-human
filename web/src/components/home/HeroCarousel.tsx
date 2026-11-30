import Image from 'next/image';
import { Button } from '@/components/ui/Button';
import { Carousel } from '@/components/ui/Carousel';
import { Container } from '@/components/ui/Container';
import type { HeroSlide } from '@/types/content';

/** Hero banners. Only the first slide carries the page <h1> and a priority image. */
export function HeroCarousel({ slides }: { slides: HeroSlide[] }) {
  return (
    <section aria-label="Featured" className="pt-4 md:pt-6">
      <Container>
        <Carousel label="Featured offers" autoPlay={6000} showDots gapClassName="gap-4">
          {slides.map((slide, index) => {
            const Title = index === 0 ? 'h1' : 'p';
            return (
              <div
                key={slide.id}
                className="grid h-full overflow-hidden rounded-3xl bg-gradient-to-br from-primary-50 via-white to-accent-50 md:grid-cols-2 md:items-center"
              >
                <div className="order-2 px-5 pt-2 pb-7 md:order-1 md:px-12 md:py-14">
                  <p className="text-caption font-bold uppercase tracking-wider text-primary-700">{slide.eyebrow}</p>
                  <Title className="mt-2 text-h1 font-extrabold text-ink md:text-display">{slide.title}</Title>
                  <p className="mt-3 max-w-md text-small text-slate-600 md:text-body">{slide.description}</p>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <Button href={slide.primaryCta.href} size="lg" variant="accent">
                      {slide.primaryCta.label}
                    </Button>
                    {slide.secondaryCta ? (
                      <Button href={slide.secondaryCta.href} size="lg" variant="outline">
                        {slide.secondaryCta.label}
                      </Button>
                    ) : null}
                  </div>
                </div>
                <div className="relative order-1 aspect-[4/3] md:order-2 md:aspect-auto md:h-full md:min-h-[420px]">
                  <Image
                    src={slide.image}
                    alt={slide.imageAlt}
                    fill
                    priority={index === 0}
                    sizes="(min-width: 768px) 50vw, 100vw"
                    className="object-contain p-4 md:p-8"
                  />
                </div>
              </div>
            );
          })}
        </Carousel>
      </Container>
    </section>
  );
}
