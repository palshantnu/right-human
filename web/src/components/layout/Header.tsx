import Link from 'next/link';
import { Logo } from '@/components/brand/Logo';
import { Icon } from '@/components/icons/Icon';
import { Container } from '@/components/ui/Container';
import { brand, primaryNav, whatsappLink } from '@/data/site';
import { getCategories } from '@/lib/catalog';
import { MobileMenu } from './MobileMenu';
import { ShopMenu } from './ShopMenu';

const iconLink = 'relative flex h-10 w-10 items-center justify-center rounded-full text-ink hover:bg-slate-100';

export async function Header() {
  const categories = await getCategories();
  const menuCategories = categories.map(({ slug, name, description }) => ({ slug, name, description }));
  const [home, ...rest] = primaryNav;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      <Container className="flex h-16 items-center gap-3 lg:h-[72px]">
        <MobileMenu nav={primaryNav} categories={menuCategories} whatsappHref={whatsappLink()} phone={brand.concernsPhone} />
        <Logo />

        <nav aria-label="Main" className="ml-6 hidden lg:block">
          <ul className="flex items-center gap-1">
            <li>
              <Link href={home.href} className="rounded-lg px-3 py-2 text-small font-semibold text-slate-700 hover:text-primary-700">
                {home.label}
              </Link>
            </li>
            <li>
              <ShopMenu categories={menuCategories} />
            </li>
            {rest.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={
                    item.href === '/find-your-business'
                      ? 'ml-1 rounded-full bg-accent-50 px-3.5 py-2 text-small font-semibold text-accent-800 hover:bg-accent-100'
                      : 'rounded-lg px-3 py-2 text-small font-semibold text-slate-700 hover:text-primary-700'
                  }
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Visual-only in the UI phase: search/wishlist/cart/account go to their placeholder pages. */}
        <div className="ml-auto flex items-center gap-0.5">
          <Link href="/products" className={iconLink} aria-label="Search products">
            <Icon name="search" size={22} />
          </Link>
          <Link href="/account" className={`${iconLink} hidden sm:flex`} aria-label="Account">
            <Icon name="user" size={22} />
          </Link>
          <Link href="/account#wishlist" className={`${iconLink} hidden sm:flex`} aria-label="Wishlist">
            <Icon name="heart" size={22} />
          </Link>
          <Link href="/cart" className={iconLink} aria-label="Cart, 0 items">
            <Icon name="cart" size={22} />
            <span className="absolute top-1 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent-700 px-1 text-[0.625rem] font-bold text-white" aria-hidden="true">
              0
            </span>
          </Link>
        </div>
      </Container>
    </header>
  );
}
