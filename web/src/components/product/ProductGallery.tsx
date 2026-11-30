'use client';

import Image from 'next/image';
import { useRef, useState, type ReactNode } from 'react';
import { cn } from '@/components/ui/cn';
import type { ProductImage } from '@/types/catalog';

/** Mobile: swipeable scroll-snap gallery with dots. Desktop: thumbnails + main image. */
export function ProductGallery({ images, badge }: { images: ProductImage[]; badge?: ReactNode }) {
  const [active, setActive] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);

  function select(index: number) {
    setActive(index);
    const track = trackRef.current;
    if (track) track.scrollTo({ left: index * track.clientWidth, behavior: 'smooth' });
  }

  return (
    <div className="flex flex-col-reverse gap-3 md:flex-row">
      <ul className="no-scrollbar flex gap-2 overflow-x-auto md:w-20 md:flex-col" aria-label="Product images">
        {images.map((image, index) => (
          <li key={image.src + index} className="shrink-0">
            <button
              type="button"
              onClick={() => select(index)}
              aria-label={`Show image ${index + 1} of ${images.length}`}
              aria-current={index === active ? 'true' : undefined}
              className={cn(
                'relative block h-16 w-16 overflow-hidden rounded-xl border-2 bg-surface md:h-20 md:w-20',
                index === active ? 'border-primary-700' : 'border-transparent hover:border-slate-300',
              )}
            >
              <Image src={image.src} alt="" fill sizes="80px" className="object-contain p-1.5" />
            </button>
          </li>
        ))}
      </ul>

      <div className="relative flex-1">
        <div
          ref={trackRef}
          className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto rounded-2xl bg-surface"
          onScroll={(e) => {
            const el = e.currentTarget;
            const index = Math.round(el.scrollLeft / el.clientWidth);
            if (index !== active) setActive(index);
          }}
        >
          {images.map((image, index) => (
            <div key={image.src + index} className="relative aspect-square w-full shrink-0 snap-center">
              <Image
                src={image.src}
                alt={image.alt}
                fill
                sizes="(min-width: 1024px) 560px, (min-width: 768px) 45vw, 100vw"
                className="object-contain p-6 md:p-10"
              />
            </div>
          ))}
        </div>
        {badge ? <div className="pointer-events-none absolute top-3 left-3">{badge}</div> : null}
      </div>
    </div>
  );
}
