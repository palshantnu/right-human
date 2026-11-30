import Link from 'next/link';
import { brand } from '@/data/site';
import { cn } from '@/components/ui/cn';

/** Right Human logo: a rising-arrow mark in a rounded square + wordmark. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cn('h-9 w-9', className)} aria-hidden="true">
      <rect width="40" height="40" rx="11" className="fill-primary-700" />
      <circle cx="15" cy="12.5" r="3.2" fill="#fff" />
      <path d="M9.5 29.5c1.1-5.5 3.2-9 5.5-9 2.6 0 3.4 4.3 6.2 4.3 2.4 0 4.2-3.8 5.8-7.8" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M23.5 16.5l3.6-.3.6 3.6" fill="none" className="stroke-accent-400" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <Link href="/" className={cn('inline-flex items-center gap-2', className)} aria-label={`${brand.name} home`}>
      <LogoMark />
      <span className={cn('text-[1.15rem] font-extrabold tracking-tight', inverted ? 'text-white' : 'text-ink')}>
        Right<span className={inverted ? 'text-accent-200' : 'text-primary-700'}>Human</span>
      </span>
    </Link>
  );
}
