import Link from 'next/link';
import { Logo } from '@/components/brand/Logo';
import { PlayStoreButton } from '@/components/brand/PlayStoreButton';
import { Icon } from '@/components/icons/Icon';
import { Container } from '@/components/ui/Container';
import { brand, policyLinks, usefulLinks, whatsappLink } from '@/data/site';
import { getCategories } from '@/lib/catalog';

function LinkColumn({ title, links }: { title: string; links: { label: string; href: string }[] }) {
  return (
    <div>
      <h2 className="text-small font-bold text-white">{title}</h2>
      <ul className="mt-4 space-y-2.5">
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className="text-small text-primary-100/80 hover:text-white">
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export async function Footer() {
  const categories = await getCategories();
  const social = brand.social.filter((s) => s.url);

  return (
    <footer className="bg-primary-900 text-primary-100">
      <Container className="grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr] lg:py-16">
        <div>
          <Logo inverted />
          <p className="mt-4 max-w-xs text-small text-primary-100/80">{brand.description}</p>
          <PlayStoreButton className="mt-6" />
          {social.length ? (
            <ul className="mt-6 flex gap-2" aria-label="Social media">
              {social.map((s) => (
                <li key={s.name}>
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={s.name}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
                  >
                    <Icon name={s.icon} />
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <LinkColumn
          title="Shop by Business"
          links={categories.map((c) => ({ label: c.name, href: `/category/${c.slug}` }))}
        />
        <LinkColumn title="Useful Links" links={usefulLinks} />
        <div className="space-y-10">
          <LinkColumn title="Our Policies" links={policyLinks} />
          <div>
            <h2 className="text-small font-bold text-white">Contact</h2>
            <ul className="mt-4 space-y-3 text-small">
              <li>
                <span className="block text-caption text-primary-100/70">For any concerns</span>
                <a href={`tel:${brand.concernsPhone.tel}`} className="inline-flex items-center gap-2 font-semibold text-white hover:underline">
                  <Icon name="phone" size={16} /> {brand.concernsPhone.display}
                </a>
              </li>
              <li>
                <span className="block text-caption text-primary-100/70">Orders on WhatsApp</span>
                <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 font-semibold text-white hover:underline">
                  <Icon name="whatsapp" size={16} /> {brand.whatsapp.display}
                </a>
              </li>
            </ul>
          </div>
        </div>
      </Container>
      <div className="border-t border-white/10">
        <Container className="flex flex-col gap-2 py-5 text-caption text-primary-100/70 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {brand.name}. All rights reserved.</p>
          <p>Android app: <a href={brand.playStoreUrl} className="underline hover:text-white" target="_blank" rel="noopener noreferrer">Right Human on Google Play</a></p>
        </Container>
      </div>
    </footer>
  );
}
