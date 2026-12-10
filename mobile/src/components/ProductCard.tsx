import { useT } from '../lib/i18n';
import { Ionicons } from '@react-native-vector-icons/ionicons/static';
import { router } from '../navigation/router';
import { memo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { productImage } from '../lib/assets';
import { formatINR } from '../lib/format';
import type { Product } from '../lib/types';
import { useStore } from '../store/StoreProvider';
import { colors, radius, shadow, space } from '../theme';
import { AppImage } from './AppImage';
import { Badge, SectionHeader } from './ui';

export const openProduct = (p: Pick<Product, 'variant_id'>) => router.push(`/product/${p.variant_id}`);

/** Product tile: image well, % OFF badge, wishlist heart, name, price + MRP, ADD button */
export const ProductCard = memo(function ProductCard({ product, width }: { product: Product; width?: number }) {
  const { addToCart, toggleWishlist, inWishlist } = useStore();
  const t = useT();
  const [adding, setAdding] = useState(false);
  const saved = inWishlist(product.variant_id);

  return (
    <Pressable
      onPress={() => openProduct(product)}
      accessibilityRole="button"
      accessibilityLabel={`${product.name}, ${formatINR(product.price)}`}
      style={({ pressed }) => [styles.card, width ? { width } : { flex: 1 }, { opacity: pressed ? 0.94 : 1 }]}
    >
      <View style={styles.imageWell}>
        <AppImage uri={productImage(product.image)} style={styles.image} label={product.name} />
        {product.discount >= 5 ? (
          <View style={styles.badge}>
            <Badge label={`${product.discount}% OFF`} />
          </View>
        ) : null}
        <Pressable
          onPress={() => toggleWishlist(product)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={saved ? 'Remove from wishlist' : 'Save to wishlist'}
          style={styles.heart}
        >
          <Ionicons name={saved ? 'heart' : 'heart-outline'} size={18} color={saved ? colors.brand : colors.muted} />
        </Pressable>
      </View>
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={2}>{t(product.name)}</Text>
        <View style={styles.priceRow}>
          <Text style={styles.price}>{formatINR(product.price)}</Text>
          {product.mrp > product.price ? <Text style={styles.mrp}>{formatINR(product.mrp)}</Text> : null}
        </View>
        {product.advance_amount > 0 ? <Text style={styles.advance}>Book at {formatINR(product.advance_amount)}</Text> : <View style={{ height: 16 }} />}
        <Pressable
          onPress={async () => {
            setAdding(true);
            await addToCart(product);
            setAdding(false);
          }}
          disabled={adding}
          accessibilityRole="button"
          accessibilityLabel={`Add ${product.name} to cart`}
          style={({ pressed }) => [styles.add, { opacity: pressed ? 0.8 : 1 }]}
        >
          {adding ? <ActivityIndicator size="small" color={colors.primary} /> : <Text style={styles.addText}>ADD</Text>}
        </Pressable>
      </View>
    </Pressable>
  );
});

export function ProductRail({ title, subtitle, products, onViewAll }: { title: string; subtitle?: string; products: Product[]; onViewAll?: () => void }) {
  if (!products.length) return null;
  return (
    <View style={{ marginTop: space.xl }}>
      <SectionHeader title={title} subtitle={subtitle} action={onViewAll ? 'View all' : undefined} onAction={onViewAll} />
      <FlatList
        horizontal
        data={products}
        keyExtractor={(p) => `${p.variant_id}`}
        renderItem={({ item }) => <ProductCard product={item} width={164} />}
        contentContainerStyle={{ paddingHorizontal: space.lg, gap: space.md, paddingBottom: 6 }}
        showsHorizontalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.white, borderRadius: radius.lg, overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, ...shadow },
  imageWell: { backgroundColor: colors.surface, aspectRatio: 1 },
  image: { width: '100%', height: '100%' },
  badge: { position: 'absolute', top: 8, left: 8 },
  heart: { position: 'absolute', top: 6, right: 6, width: 32, height: 32, borderRadius: 16, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  body: { padding: 10 },
  name: { fontSize: 13, lineHeight: 18, fontWeight: '600', color: colors.ink, minHeight: 36 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6, marginTop: 6 },
  price: { fontSize: 15, fontWeight: '800', color: colors.ink },
  mrp: { fontSize: 12, color: colors.muted, textDecorationLine: 'line-through' },
  advance: { fontSize: 11, color: colors.primary, fontWeight: '600', marginTop: 2, height: 16 },
  add: { marginTop: 8, height: 34, borderRadius: radius.sm, borderWidth: 1.5, borderColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  addText: { color: colors.primary, fontWeight: '800', fontSize: 13, letterSpacing: 0.5 },
});
