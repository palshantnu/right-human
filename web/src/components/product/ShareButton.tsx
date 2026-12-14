'use client';

import { useState } from 'react';
import { Icon } from '@/components/icons/Icon';
import { cn } from '@/components/ui/cn';

/**
 * Share a product with its main photo (as the old app did). Phones that support sharing files get the
 * photo + text + link; others share text + link; desktops without sharing copy the link.
 */
export function ShareButton({ name, price, image, className }: { name: string; price: string; image?: string | null; className?: string }) {
  const [note, setNote] = useState<string | null>(null);

  async function share() {
    const url = window.location.href.split('#')[0];
    const text = `${name} – ${price}`;
    const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
    try {
      if (image && nav.share && nav.canShare) {
        // through the site's own image optimizer, so the photo is same-origin (no CORS needed)
        const src = /^https?:\/\//.test(image) ? `/_next/image?url=${encodeURIComponent(image)}&w=1080&q=85` : image;
        const blob = await fetch(src).then((r) => (r.ok ? r.blob() : Promise.reject(new Error('image'))));
        const ext = blob.type.split('/')[1]?.replace('jpeg', 'jpg') || 'jpg';
        const file = new File([blob], `right-human-product.${ext}`, { type: blob.type || 'image/jpeg' });
        if (nav.canShare({ files: [file] })) {
          await nav.share({ files: [file], title: name, text: `${text}\n${url}` });
          return;
        }
      }
    } catch (err) {
      if ((err as Error).name === 'AbortError') return; // the customer closed the share sheet
      // photo could not be attached: share the link instead
    }
    try {
      if (nav.share) {
        await nav.share({ title: name, text, url });
        return;
      }
      await navigator.clipboard.writeText(`${text}\n${url}`);
      setNote('Link copied');
      setTimeout(() => setNote(null), 2000);
    } catch (err) {
      if ((err as Error).name !== 'AbortError') setNote('Could not share');
    }
  }

  return (
    <button
      type="button"
      onClick={share}
      aria-label={`Share ${name}`}
      className={cn('relative inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-accent-700 transition hover:bg-surface', className)}
    >
      <Icon name="share" size={20} />
      {note ? (
        <span role="status" className="absolute top-full right-0 mt-1 whitespace-nowrap rounded-md bg-ink px-2 py-1 text-caption text-white">
          {note}
        </span>
      ) : null}
    </button>
  );
}
