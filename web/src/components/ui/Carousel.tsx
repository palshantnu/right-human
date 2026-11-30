'use client';

import { Children, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from '@/components/icons/Icon';
import { cn } from './cn';

type CarouselProps = {
  children: ReactNode;
  /** Accessible name, e.g. "Featured offers". */
  label: string;
  /** Width classes for each slide, e.g. "w-full" or "w-[80%] md:w-1/3". */
  slideClassName?: string;
  className?: string;
  gapClassName?: string;
  showArrows?: boolean;
  showDots?: boolean;
  /** Auto-advance interval in ms (paused on hover/focus and for reduced motion). */
  autoPlay?: number;
};

/** Lightweight scroll-snap carousel: native touch scrolling, no carousel library. */
export function Carousel({
  children,
  label,
  slideClassName = 'w-full',
  className,
  gapClassName = 'gap-4',
  showArrows = true,
  showDots = false,
  autoPlay,
}: CarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);
  const slides = Children.toArray(children);
  const count = slides.length;

  const slideWidth = useCallback(() => {
    const track = trackRef.current;
    const first = track?.firstElementChild as HTMLElement | null;
    if (!track || !first) return 0;
    const gap = Number.parseFloat(getComputedStyle(track).columnGap || '0') || 0;
    return first.offsetWidth + gap;
  }, []);

  const goTo = useCallback(
    (index: number) => {
      const track = trackRef.current;
      if (!track) return;
      track.scrollTo({ left: index * slideWidth(), behavior: 'smooth' });
    },
    [slideWidth],
  );

  const step = useCallback(
    (dir: 1 | -1) => {
      const track = trackRef.current;
      if (!track) return;
      const maxScroll = track.scrollWidth - track.clientWidth;
      if (dir === 1 && track.scrollLeft >= maxScroll - 4) {
        track.scrollTo({ left: 0, behavior: 'smooth' });
        return;
      }
      track.scrollBy({ left: dir * Math.max(slideWidth(), track.clientWidth * 0.8), behavior: 'smooth' });
    },
    [slideWidth],
  );

  // Track position → active dot and arrow state.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return undefined;
    const onScroll = () => {
      const width = slideWidth() || 1;
      setActive(Math.min(count - 1, Math.round(track.scrollLeft / width)));
      setAtStart(track.scrollLeft <= 4);
      setAtEnd(track.scrollLeft >= track.scrollWidth - track.clientWidth - 4);
    };
    onScroll();
    track.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      track.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [count, slideWidth]);

  // Auto-play (respects reduced motion and pauses when the tab is hidden).
  useEffect(() => {
    if (!autoPlay || paused || count < 2) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') step(1);
    }, autoPlay);
    return () => window.clearInterval(id);
  }, [autoPlay, paused, count, step]);

  return (
    <div
      className={cn('relative', className)}
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div ref={trackRef} className={cn('no-scrollbar flex snap-x snap-mandatory overflow-x-auto scroll-smooth', gapClassName)}>
        {slides.map((slide, index) => (
          <div
            key={index}
            role="group"
            aria-roledescription="slide"
            aria-label={`${index + 1} of ${count}`}
            className={cn('shrink-0 snap-start', slideClassName)}
          >
            {slide}
          </div>
        ))}
      </div>

      {showArrows && count > 1 ? (
        <>
          <button
            type="button"
            onClick={() => step(-1)}
            disabled={atStart}
            aria-label="Previous"
            className="absolute top-1/2 left-2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-ink shadow-card transition hover:bg-white disabled:opacity-0 md:flex"
          >
            <Icon name="chevron-left" />
          </button>
          <button
            type="button"
            onClick={() => step(1)}
            disabled={atEnd && !autoPlay}
            aria-label="Next"
            className="absolute top-1/2 right-2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-ink shadow-card transition hover:bg-white disabled:opacity-0 md:flex"
          >
            <Icon name="chevron-right" />
          </button>
        </>
      ) : null}

      {showDots && count > 1 ? (
        <div className="mt-4 flex justify-center gap-2">
          {slides.map((_, index) => (
            <button
              key={index}
              type="button"
              onClick={() => goTo(index)}
              aria-label={`Go to slide ${index + 1}`}
              aria-current={index === active ? 'true' : undefined}
              className={cn('h-2 rounded-full transition-all', index === active ? 'w-6 bg-primary-700' : 'w-2 bg-slate-300 hover:bg-slate-400')}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
