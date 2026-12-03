'use client';

import { usePathname } from 'next/navigation';
import { Icon } from '@/components/icons/Icon';
import { cn } from '@/components/ui/cn';

/**
 * Floating WhatsApp button on every page, kept clear of the mobile bottom bars.
 * On a product page it sends that product's link, like the old site (text = /product/show/{variant id}).
 */
export function FloatingWhatsApp({ href, number, siteUrl }: { href: string; number: string; siteUrl: string }) {
  const pathname = usePathname();
  const onProduct = pathname.startsWith('/product/show/');
  const variantId = onProduct ? pathname.split('/')[3] : null;
  const link = variantId && /^\d+$/.test(variantId)
    ? `https://api.whatsapp.com/send?phone=${number}&text=${encodeURIComponent(`${siteUrl}/product/show/${variantId}`)}`
    : href;
  return (
    <a
      href={link}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Right Human on WhatsApp"
      className={cn(
        'fixed right-4 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-whatsapp text-white shadow-card-hover ring-4 ring-white transition hover:scale-105 lg:right-6 lg:bottom-6',
        onProduct ? 'bottom-24' : 'bottom-20',
      )}
    >
      <Icon name="whatsapp" size={28} />
    </a>
  );
}
