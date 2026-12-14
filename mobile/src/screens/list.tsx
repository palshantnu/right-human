import { Ionicons } from '@react-native-vector-icons/ionicons/static';
import { useParams } from '../navigation/router';
import { ScreenOptions } from '../navigation/ScreenOptions';
import { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { ProductGrid } from '../components/ProductGrid';
import { Chip, Empty, ErrorState, Loading } from '../components/ui';
import { useAsync } from '../hooks/useAsync';
import * as api from '../lib/api';
import { useStore } from '../store/StoreProvider';
import { colors, space } from '../theme';
import { WhatsAppFab } from '../components/WhatsAppFab';

const TITLES: Record<api.ListKind, string> = { new: 'New arrivals', today: "Today's deals", featured: 'Featured', best: 'Best sellers' };
type Sort = 'popular' | 'low' | 'high' | 'discount';
const SORTS: { id: Sort; label: string }[] = [
  { id: 'popular', label: 'Popular' },
  { id: 'low', label: 'Price: low to high' },
  { id: 'high', label: 'Price: high to low' },
  { id: 'discount', label: 'Biggest discount' },
];

/** viewallnewArrival / viewalltodaydealProduct / viewallfeatureProduct / viewallbestProduct */
export default function ProductList() {
  const { kind } = useParams<{ kind: api.ListKind }>();
  const k: api.ListKind = kind in TITLES ? kind : 'new';
  const { userId } = useStore();
  const q = useAsync(() => api.getList(k, userId), [k, userId]);
  const [sort, setSort] = useState<Sort>('popular');
  const items = useMemo(() => {
    const list = [...(q.data ?? [])];
    if (sort === 'low') list.sort((a, b) => a.price - b.price);
    if (sort === 'high') list.sort((a, b) => b.price - a.price);
    if (sort === 'discount') list.sort((a, b) => b.discount - a.discount);
    return list;
  }, [q.data, sort]);

  return (
    <>
      <ScreenOptions options={{ title: TITLES[k] }} />
      {q.loading && !q.data ? <Loading /> : q.error && !q.data ? <ErrorState message={q.error} onRetry={q.reload} /> : (
        <ProductGrid
          products={items}
          refreshing={q.refreshing}
          onRefresh={q.refresh}
          header={
            <View style={{ marginBottom: space.md }}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm, alignItems: 'center' }}>
                <Ionicons name="swap-vertical" size={18} color={colors.muted} />
                {SORTS.map((s) => <Chip key={s.id} label={s.label} active={s.id === sort} onPress={() => setSort(s.id)} />)}
              </ScrollView>
            </View>
          }
          empty={<Empty title="No products" />}
        />
      )}
      <WhatsAppFab />
    </>
  );
}
