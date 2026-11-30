import type { Metadata } from 'next';
import Link from 'next/link';
import { Icon, type IconKey } from '@/components/icons/Icon';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Container } from '@/components/ui/Container';
import { buildMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({ title: 'My Account', description: 'Your Right Human account.', path: '/account', noIndex: true });
}

const sections: { id: string; icon: IconKey; title: string; empty: string; cta: { label: string; href: string } }[] = [
  { id: 'orders', icon: 'package', title: 'My orders', empty: 'You haven’t placed any orders yet.', cta: { label: 'Start shopping', href: '/products' } },
  { id: 'wishlist', icon: 'heart', title: 'Wishlist', empty: 'Save machines you like to compare them later.', cta: { label: 'Browse products', href: '/products' } },
  { id: 'addresses', icon: 'map-pin', title: 'Addresses', empty: 'No saved addresses.', cta: { label: 'Add address', href: '/account' } },
];

/** STATIC MOCKUP: no auth yet. */
export default function AccountPage() {
  return (
    <Container className="py-8 md:py-12">
      <h1 className="text-h2 font-bold md:text-h1">My account</h1>
      <div className="mt-6 grid gap-6 lg:grid-cols-[280px_1fr]">
        <Card className="h-fit">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-50 text-primary-700">
              <Icon name="user" size={24} />
            </span>
            <div>
              <p className="font-bold text-ink">Guest</p>
              <p className="text-caption text-slate-500">Not signed in</p>
            </div>
          </div>
          <Button href="/login" variant="primary" fullWidth className="mt-5">
            Sign in
          </Button>
          <nav aria-label="Account" className="mt-5 border-t border-slate-200 pt-4">
            <ul className="space-y-1">
              {sections.map((s) => (
                <li key={s.id}>
                  <Link href={`#${s.id}`} className="flex items-center gap-2 rounded-lg px-3 py-2 text-small text-slate-700 hover:bg-surface">
                    <Icon name={s.icon} size={18} /> {s.title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </Card>
        <div className="space-y-4">
          {sections.map((s) => (
            <Card as="section" key={s.id} id={s.id} aria-labelledby={`${s.id}-heading`} className="scroll-mt-24">
              <h2 id={`${s.id}-heading`} className="flex items-center gap-2 text-h3 font-bold">
                <Icon name={s.icon} size={20} className="text-primary-700" /> {s.title}
              </h2>
              <p className="mt-2 text-small text-slate-600">{s.empty}</p>
              <Button href={s.cta.href} variant="outline" size="sm" className="mt-4">
                {s.cta.label}
              </Button>
            </Card>
          ))}
        </div>
      </div>
    </Container>
  );
}
