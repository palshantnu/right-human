import { Stack, useLocalSearchParams } from 'expo-router';
import { ProductGrid } from '../../components/ProductGrid';
import { Empty, ErrorState, Loading } from '../../components/ui';
import { useAsync } from '../../hooks/useAsync';
import * as api from '../../lib/api';

/** Products of one business (Allproduct/{section_slug}) */
export default function SectionProducts() {
  const { slug, title } = useLocalSearchParams<{ slug: string; title?: string }>();
  const q = useAsync(() => api.getSectionProducts(String(slug)), [slug]);
  return (
    <>
      <Stack.Screen options={{ title: title || 'Products' }} />
      {q.loading && !q.data ? <Loading /> : q.error && !q.data ? <ErrorState message={q.error} onRetry={q.reload} /> : (
        <ProductGrid
          products={q.data?.items ?? []}
          refreshing={q.refreshing}
          onRefresh={q.refresh}
          empty={<Empty title="No products yet" text="New machines for this business are coming soon. Ask us on WhatsApp." />}
        />
      )}
    </>
  );
}
