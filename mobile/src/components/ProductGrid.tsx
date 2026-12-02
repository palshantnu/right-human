import type { ReactElement } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import type { Product } from '../lib/types';
import { colors, space } from '../theme';
import { ProductCard } from './ProductCard';

/** Two-column product grid used by lists, search and category pages */
export function ProductGrid({ products, header, empty, refreshing, onRefresh }: {
  products: Product[];
  header?: ReactElement;
  empty?: ReactElement;
  refreshing?: boolean;
  onRefresh?: () => void;
}) {
  return (
    <FlatList
      data={products}
      numColumns={2}
      keyExtractor={(p) => `${p.variant_id}`}
      renderItem={({ item, index }) => (
        <View style={{ flex: 1, maxWidth: '50%', paddingLeft: index % 2 ? space.sm / 2 : 0, paddingRight: index % 2 ? 0 : space.sm / 2 }}>
          <ProductCard product={item} />
        </View>
      )}
      ListHeaderComponent={header}
      ListEmptyComponent={empty}
      columnWrapperStyle={{ marginBottom: space.md }}
      contentContainerStyle={{ padding: space.lg, paddingBottom: 40, flexGrow: 1 }}
      style={{ backgroundColor: colors.surface }}
      refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.primary} /> : undefined}
    />
  );
}
