import type { Metadata } from 'next';
import { Checkout } from '@/components/shop/Checkout';
import { Container } from '@/components/ui/Container';
import { buildMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({ title: 'Checkout', description: 'Checkout', path: '/product/checkout', noIndex: true });
}

/** Old URL /product/checkout (cart checkout) */
export default function CheckoutPage() {
  return (
    <Container className="py-8 md:py-12">
      <h1 className="mb-6 text-h2 font-bold md:text-h1">Checkout</h1>
      <Checkout mode="cart" />
    </Container>
  );
}
