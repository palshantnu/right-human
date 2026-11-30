'use client';

import { useEffect, useState } from 'react';

/** Thin top bar that rotates short messages. Static for reduced-motion users. */
export function AnnouncementBar({ messages, interval = 4000 }: { messages: string[]; interval?: number }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || messages.length < 2) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % messages.length), interval);
    return () => window.clearInterval(id);
  }, [paused, messages.length, interval]);

  return (
    <div
      className="bg-primary-800 text-white"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <p className="mx-auto flex h-9 max-w-7xl items-center justify-center px-4 text-center text-caption font-medium sm:text-small">
        <span key={index} className="animate-marquee-fade truncate">
          {messages[index]}
        </span>
      </p>
    </div>
  );
}
