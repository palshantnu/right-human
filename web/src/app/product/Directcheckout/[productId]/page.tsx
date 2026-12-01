import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Checkout } from '@/components/shop/Checkout';
import { Container } from '@/components/ui/Container';
import { apiGetData } from '@/lib/api';
import { buildMetadata } from '@/lib/seo';
import type { ProductList } from '@/types/catalog';

type Props = { params: Promise<{ productId: string }>; searchParams: Promise<{ variant?: string }> };

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({ title: 'Buy now', description: 'Checkout', path: '/product/checkout', noIndex: true });
}

/** Old URL /product/Directcheckout/{product_id} (buy now). ?variant= picks the option chosen on the product page. */
export default async function DirectCheckoutPage({ params, searchParams }: Props) {
  const { productId } = await params;
  const { variant } = await searchParams;
  let variantId = variant && /^\d+$/.test(variant) ? Number(variant) : null;
  if (!variantId) {
    // Old links only carry the product id: use its first active variant.
    const all = await apiGetData<ProductList>('/api/web/products/new-arrival', { revalidate: 60 }).catch(() => null);
    variantId = all?.items.find((i) => String(i.product_id) === productId)?.variant_id ?? null;
  }
  if (!variantId) notFound();
  return (
    <Container className="py-8 md:py-12">
      <h1 className="mb-6 text-h2 font-bold md:text-h1">Buy now</h1>
      <Checkout mode="direct" variantId={variantId} />
    </Container>
  );
}
