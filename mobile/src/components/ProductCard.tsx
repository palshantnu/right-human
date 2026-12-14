import { useT } from '../lib/i18n';
import { Ionicons } from '@react-native-vector-icons/ionicons/static';
import { router } from '../navigation/router';
import { memo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { productImage } from '../lib/assets';
import { formatINR } from '../lib/format';
import type { Product } from '../lib/types';
import { useStore } from '../store/StoreProvider';
import { colors, radius, space } from '../theme';
import { AppImage } from './AppImage';
import { SectionHeader } from './ui';

export const openProduct = (p: Pick<Product, 'variant_id'>) => router.push(`/product/${p.variant_id}`);

/** Product tile: image well with heart, name, price + struck MRP + green % off, ADD button */
export const ProductCard = memo(function ProductCard({ product, width }: { product: Product; width?: number }) {
  const { addToCart, toggleWishlist, inWishlist } = useStore();
  const t = useT();
  const [adding, setAdding] = useState(false);
  const saved = inWishlist(product.variant_id);
  const off = product.discount >= 5 ? product.discount : 0;
  const outOfStock = product.stock !== null && Number(product.stock) <= 0;

  return (
    <Pressable
      onPress={() => openProduct(product)}
      accessibilityRole="button"
      accessibilityLabel={`${product.name}, ${formatINR(product.price)}`}
      style={({ pressed }) => [styles.card, width ? { width } : { flex: 1 }, { opacity: pressed ? 0.94 : 1 }]}
    >
      <View style={styles.imageWell}>
        <AppImage uri={productImage(product.image)} style={styles.image} label={product.name} />
        {off >= 30 ? (
          <View style={styles.ribbon}>
            <Ionicons name="flash" size={10} color={colors.white} />
            <Text style={styles.ribbonText}>{t('Hot deal')}</Text>
          </View>
        ) : null}
        <Pressable
          onPress={() => toggleWishlist(product)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={saved ? 'Remove from wishlist' : 'Save to wishlist'}
          style={styles.heart}
        >
          <Ionicons name={saved ? 'heart' : 'heart-outline'} size={17} color={saved ? colors.brand : colors.text} />
        </Pressable>
        {outOfStock ? (
          <View style={styles.soldOut}><Text style={styles.soldOutText}>{t('Out of stock')}</Text></View>
        ) : null}
      </View>
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={2}>{t(product.name)}</Text>
        <View style={styles.priceRow}>
          {off ? <Text style={styles.off}>↓{off}%</Text> : null}
          {product.mrp > product.price ? <Text style={styles.mrp}>{formatINR(product.mrp)}</Text> : null}
          <Text style={styles.price}>{formatINR(product.price)}</Text>
        </View>
        {product.advance_amount > 0 ? (
          <Text style={[styles.free, { color: colors.primary }]} numberOfLines={1}>{t('Book at')} {formatINR(product.advance_amount)}</Text>
        ) : (
          <Text style={styles.free} numberOfLines={1}>{t('Free setup training')}</Text>
        )}
        <Pressable
          onPress={async () => {
            setAdding(true);
            await addToCart(product);
            setAdding(false);
          }}
          disabled={adding || outOfStock}
          accessibilityRole="button"
          accessibilityLabel={`Add ${product.name} to cart`}
          style={({ pressed }) => [styles.add, { opacity: pressed ? 0.8 : outOfStock ? 0.4 : 1 }]}
        >
          {adding ? <ActivityIndicator size="small" color={colors.white} /> : (
            <>
              <Ionicons name="cart-outline" size={15} color={colors.white} />
              <Text style={styles.addText}>{t('Add to cart')}</Text>
            </>
          )}
        </Pressable>
      </View>
    </Pressable>
  );
});

export function ProductRail({ title, subtitle, products, onViewAll, light, style }: { title: string; subtitle?: string; products: Product[]; onViewAll?: () => void; light?: boolean; style?: StyleProp<ViewStyle> }) {
  if (!products.length) return null;
  return (
    <View style={[styles.rail, style]}>
      {title ? <SectionHeader title={title} subtitle={subtitle} action={onViewAll ? 'View all' : undefined} onAction={onViewAll} light={light} /> : null}
      <FlatList
        horizontal
        data={products}
        keyExtractor={(p) => `${p.variant_id}`}
        renderItem={({ item }) => <ProductCard product={item} width={156} />}
        contentContainerStyle={{ paddingHorizontal: space.lg, gap: space.sm, paddingBottom: 2 }}
        showsHorizontalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  rail: { backgroundColor: colors.white, paddingVertical: space.lg, marginTop: space.sm },
  card: { backgroundColor: colors.white, borderRadius: radius.md, overflow: 'hidden', borderWidth: 1, borderColor: colors.line },
  imageWell: { backgroundColor: colors.well, aspectRatio: 1, margin: 6, borderRadius: radius.sm, overflow: 'hidden' },
  image: { width: '100%', height: '100%' },
  ribbon: { position: 'absolute', top: 6, left: 6, flexDirection: 'row', alignItems: 'center', gap: 2, backgroundColor: colors.brand, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  ribbonText: { color: colors.white, fontSize: 10, fontWeight: '800' },
  heart: { position: 'absolute', top: 6, right: 6, width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.95)', alignItems: 'center', justifyContent: 'center' },
  soldOut: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(29,23,20,0.7)', paddingVertical: 4, alignItems: 'center' },
  soldOutText: { color: colors.white, fontSize: 11, fontWeight: '700' },
  body: { paddingHorizontal: 10, paddingBottom: 10, paddingTop: 2 },
  name: { fontSize: 13, lineHeight: 18, fontWeight: '500', color: colors.ink, minHeight: 36 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', columnGap: 5, marginTop: 6 },
  off: { fontSize: 13, fontWeight: '800', color: colors.success },
  mrp: { fontSize: 12, color: colors.muted, textDecorationLine: 'line-through' },
  price: { fontSize: 15, fontWeight: '800', color: colors.ink },
  free: { marginTop: 5, fontSize: 11, color: colors.success, fontWeight: '600', height: 19, paddingTop: 2 },
  add: { marginTop: 8, height: 34, borderRadius: radius.sm, backgroundColor: colors.primary, flexDirection: 'row', gap: 5, alignItems: 'center', justifyContent: 'center' },
  addText: { color: colors.white, fontWeight: '700', fontSize: 12 },
});
