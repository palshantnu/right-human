import Image from 'next/image';
import Link from 'next/link';
import { brand } from '@/data/site';
import { cn } from '@/components/ui/cn';

/** Small square mark (login page, icons) in the logo colour. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cn('h-9 w-9', className)} aria-hidden="true">
      <rect width="40" height="40" rx="11" className="fill-primary-600" />
      <text x="20" y="27" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontSize="17" fontWeight="800" fill="#fff">RH</text>
    </svg>
  );
}

/** The real Right Human logo (from the old site: public/images/website/1704261833.png). */
export function Logo({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <Link href="/" className={cn('inline-flex shrink-0 items-center', inverted && 'rounded-xl bg-white px-3 py-1.5', className)} aria-label={`${brand.name} home`}>
      <Image src="/images/brand/logo.png" alt={brand.name} width={300} height={100} priority={!inverted} className="h-11 w-auto lg:h-12" />
    </Link>
  );
}
