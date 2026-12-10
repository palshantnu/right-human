import Link from 'next/link';
import { Logo } from '@/components/brand/Logo';
import { Icon } from '@/components/icons/Icon';
import { Container } from '@/components/ui/Container';
import { brand, primaryNav, whatsappLink } from '@/data/site';
import { getMenu } from '@/lib/catalog';
import { AccountLink, CartBadge } from './CartBadge';
import { LanguageSwitcher } from './LanguageSwitcher';
import { MobileMenu } from './MobileMenu';
import { SearchBox } from './SearchBox';
import { ShopMenu } from './ShopMenu';

const iconLink = 'relative flex h-10 w-10 items-center justify-center rounded-full text-ink hover:bg-slate-100';

export async function Header() {
  const categories = await getMenu();
  const [home, ...rest] = primaryNav;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      <Container className="flex h-16 items-center gap-3 lg:h-[72px]">
        <MobileMenu nav={primaryNav} categories={categories} whatsappHref={whatsappLink()} phone={brand.concernsPhone} />
        <span translate="no" className="notranslate contents">
          <Logo />
        </span>

        <nav aria-label="Main" className="ml-2 hidden lg:block">
          <ul className="flex items-center gap-1">
            <li>
              <Link href={home.href} className="whitespace-nowrap rounded-lg px-2.5 py-2 text-small font-semibold text-slate-700 hover:text-primary-700">
                {home.label}
              </Link>
            </li>
            <li>
              <ShopMenu categories={categories} />
            </li>
            {rest.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={
                    item.href === '/find-your-business'
                      ? 'ml-1 whitespace-nowrap rounded-full bg-primary-50 px-3.5 py-2 text-small font-semibold text-primary-700 hover:bg-primary-100'
                      : 'whitespace-nowrap rounded-lg px-2.5 py-2 text-small font-semibold text-slate-700 hover:text-primary-700'
                  }
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <SearchBox className="ml-auto hidden w-52 xl:block 2xl:w-72" />

        <div className="ml-auto flex items-center gap-0.5 xl:ml-2">
          <LanguageSwitcher />
          <Link href="/products" className={`${iconLink} xl:hidden`} aria-label="Search products">
            <Icon name="search" size={22} />
          </Link>
          <AccountLink className={`${iconLink} hidden sm:flex`} />
          <Link href="/wishlist" className={`${iconLink} hidden sm:flex`} aria-label="Wishlist">
            <Icon name="heart" size={22} />
          </Link>
          <CartBadge className={iconLink} />
        </div>
      </Container>
    </header>
  );
}
