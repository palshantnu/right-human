import type { Metadata } from 'next';
import { WishlistView } from '@/components/shop/CartView';
import { Container } from '@/components/ui/Container';
import { buildMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({ title: 'Wishlist', description: 'Your saved products.', path: '/wishlist', noIndex: true });
}

export default function WishlistPage() {
  return (
    <Container className="py-8 md:py-12">
      <h1 className="mb-6 text-h2 font-bold md:text-h1">Your wishlist</h1>
      <WishlistView />
    </Container>
  );
}
