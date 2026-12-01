import type { Metadata } from 'next';
import { OrderSuccess } from '@/components/shop/OrderSuccess';
import { Container } from '@/components/ui/Container';
import { buildMetadata } from '@/lib/seo';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({ title: 'Order placed', description: 'Order placed', path: '/product/order/success', noIndex: true });
}

/** Old URL /product/order/success/{id} */
export default async function OrderSuccessPage({ params }: Props) {
  const { id } = await params;
  return (
    <Container className="py-10 md:py-16">
      <OrderSuccess orderId={id} />
    </Container>
  );
}
