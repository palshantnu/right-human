'use client';

import Image from 'next/image';
import { useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { cn } from '@/components/ui/cn';

export type GalleryImage = { src: string; alt: string };

/** How much bigger the zoom panel shows the image. */
const ZOOM = 2.5;

/**
 * Main image with thumbnails below it.
 * Mobile: swipe between images. Desktop (lg+): hovering the main image shows a lens and a zoomed view
 * beside it (like Flipkart); the zoom panel covers the product details while the pointer is on the image.
 */
export function ProductGallery({ images, badge }: { images: GalleryImage[]; badge?: ReactNode }) {
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  function select(index: number) {
    setActive(index);
    const track = trackRef.current;
    if (track) track.scrollTo({ left: index * track.clientWidth, behavior: 'smooth' });
  }

  function onMove(e: MouseEvent<HTMLDivElement>) {
    // only with a real mouse on large screens (touch devices keep swiping)
    if (!window.matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)').matches) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    setZoom({ x, y });
  }

  const current = images[active];
  const lens = 100 / ZOOM; // lens size in % of the image
  const lensLeft = zoom ? Math.min(100 - lens, Math.max(0, zoom.x * 100 - lens / 2)) : 0;
  const lensTop = zoom ? Math.min(100 - lens, Math.max(0, zoom.y * 100 - lens / 2)) : 0;

  return (
    <div className="flex flex-col gap-3">
      <div className="relative" onMouseMove={onMove} onMouseLeave={() => setZoom(null)}>
        <div
          ref={trackRef}
          className={cn('no-scrollbar flex snap-x snap-mandatory overflow-x-auto rounded-2xl bg-surface', zoom && 'lg:cursor-crosshair')}
          onScroll={(e) => {
            const el = e.currentTarget;
            const index = Math.round(el.scrollLeft / el.clientWidth);
            if (index !== active) setActive(index);
          }}
        >
          {images.map((image, index) => (
            <div key={image.src} className="relative aspect-square w-full shrink-0 snap-center">
              <Image src={image.src} alt={image.alt} fill priority={index === 0} sizes="(min-width: 1024px) 560px, 100vw" className="object-contain p-4 md:p-8" />
            </div>
          ))}
        </div>
        {badge ? <div className="pointer-events-none absolute top-3 left-3">{badge}</div> : null}

        {zoom && current ? (
          <>
            {/* lens over the hovered part */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute hidden border border-primary-700/40 bg-primary-700/10 lg:block"
              style={{ left: `${lensLeft}%`, top: `${lensTop}%`, width: `${lens}%`, height: `${lens}%` }}
            />
            {/* zoomed view to the right of the image */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-[calc(100%+1.5rem)] z-30 hidden aspect-square w-full overflow-hidden rounded-2xl border border-slate-200 bg-white bg-no-repeat shadow-2xl lg:block"
              style={{
                backgroundImage: `url("${current.src}")`,
                backgroundSize: `${ZOOM * 100}%`,
                backgroundPosition: `${(lensLeft / (100 - lens)) * 100 || 0}% ${(lensTop / (100 - lens)) * 100 || 0}%`,
              }}
            />
          </>
        ) : null}
      </div>

      {images.length > 1 ? (
        <ul className="no-scrollbar flex gap-2 overflow-x-auto pb-1" aria-label="Product images">
          {images.map((image, index) => (
            <li key={image.src} className="shrink-0">
              <button
                type="button"
                onClick={() => select(index)}
                onMouseEnter={() => window.matchMedia('(hover: hover)').matches && select(index)}
                aria-label={`Show image ${index + 1} of ${images.length}`}
                aria-current={index === active ? 'true' : undefined}
                className={cn('relative block h-16 w-16 overflow-hidden rounded-xl border-2 bg-surface md:h-20 md:w-20', index === active ? 'border-primary-700' : 'border-transparent hover:border-slate-300')}
              >
                <Image src={image.src} alt="" fill sizes="80px" className="object-contain p-1.5" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
