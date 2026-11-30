import Link from 'next/link';
import { Container } from '@/components/ui/Container';
import { mainNav, siteConfig } from '@/config/site';

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
      <Container className="flex h-16 items-center justify-between gap-4">
        <Link href="/" className="text-lg font-bold text-brand-700" aria-label={`${siteConfig.name} home`}>
          {siteConfig.name}
        </Link>
        <nav aria-label="Main">
          <ul className="flex items-center gap-1 text-sm font-medium sm:gap-4">
            {mainNav.map((item) => (
              <li key={item.href} className={item.href === '/' ? 'hidden sm:block' : undefined}>
                <Link href={item.href} className="rounded px-2 py-1 text-slate-700 hover:text-brand-700">
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link
                href="/login"
                className="rounded-md bg-brand-600 px-3 py-1.5 text-white hover:bg-brand-700"
              >
                Login
              </Link>
            </li>
          </ul>
        </nav>
      </Container>
    </header>
  );
}
