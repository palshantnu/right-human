import type { Metadata } from 'next';
import { CartView } from '@/components/shop/CartView';
import { Container } from '@/components/ui/Container';
import { buildMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({ title: 'Cart', description: 'Your Right Human cart.', path: '/cart', noIndex: true });
}

export default function CartPage() {
  return (
    <Container className="py-8 md:py-12">
      <h1 className="mb-6 text-h2 font-bold md:text-h1">Your cart</h1>
      <CartView />
    </Container>
  );
}
