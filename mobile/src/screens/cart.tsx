import { router } from '../navigation/router';
import { useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppImage } from '../components/AppImage';
import { QtyStepper } from '../components/QtyStepper';
import { Button, Card, Empty, Small } from '../components/ui';
import { productImage } from '../lib/assets';
import { formatINR } from '../lib/format';
import { useStore } from '../store/StoreProvider';
import { colors, radius, space } from '../theme';

/** cartData/{user_id} with + / − / remove (addqtytocart, removeqtycart, removefromcart) */
export default function CartScreen() {
  const { userId, cart, refreshCart, changeQty, removeFromCart } = useStore();
  const insets = useSafeAreaInsets();
  const [busy, setBusy] = useState<number | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    refreshCart().catch(() => undefined);
  }, [refreshCart]);

  if (!userId) {
    return <Empty icon="bag-handle-outline" title="Login to see your cart" action="Login" onAction={() => router.push({ pathname: '/login', params: { redirect: '/cart' } })} />;
  }
  if (!cart.items.length) {
    return <Empty icon="bag-handle-outline" title="Your cart is empty" text="Find a machine to start your business." action="Start shopping" onAction={() => router.navigate('/')} />;
  }

  const run = async (variantId: number, fn: () => Promise<void>) => {
    setBusy(variantId);
    await fn();
    setBusy(null);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <FlatList
        data={cart.items}
        keyExtractor={(i) => `${i.variant_id}`}
        contentContainerStyle={{ padding: space.lg, gap: space.md, paddingBottom: 200 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await refreshCart().catch(() => undefined); setRefreshing(false); }} tintColor={colors.primary} />}
        renderItem={({ item }) => (
          <Card style={styles.item}>
            <Pressable onPress={() => router.push(`/product/${item.variant_id}`)}>
              <AppImage uri={productImage(item.image)} style={styles.img} label={item.name} />
            </Pressable>
            <View style={{ flex: 1 }}>
              <Text style={styles.name} numberOfLines={2}>{item.name}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6, marginTop: 4 }}>
                <Text style={styles.price}>{formatINR(item.price)}</Text>
                {item.mrp > item.price ? <Text style={styles.mrp}>{formatINR(item.mrp)}</Text> : null}
              </View>
              {item.advance_amount > 0 ? <Small style={{ color: colors.primary, marginTop: 2 }}>Advance {formatINR(item.advance_amount)} each</Small> : null}
              <View style={styles.row}>
                <QtyStepper
                  value={item.quantity}
                  disabled={busy === item.variant_id}
                  onInc={() => run(item.variant_id, () => changeQty(item, 'inc'))}
                  onDec={() => run(item.variant_id, () => changeQty(item, 'dec'))}
                />
                <Pressable onPress={() => run(item.variant_id, () => removeFromCart(item))} hitSlop={8} accessibilityRole="button">
                  <Text style={styles.remove}>Remove</Text>
                </Pressable>
              </View>
            </View>
          </Card>
        )}
      />
      <View style={[styles.summary, { paddingBottom: insets.bottom + 12 }]}>
        <View style={styles.line}><Small>Items ({cart.count})</Small><Small>{formatINR(cart.subtotal)}</Small></View>
        {cart.items.some((i) => i.mrp > i.price) ? (
          <View style={styles.line}>
            <Small style={{ color: colors.success }}>You save</Small>
            <Small style={{ color: colors.success }}>{formatINR(cart.items.reduce((s, i) => s + Math.max(0, i.mrp - i.price) * i.quantity, 0))}</Small>
          </View>
        ) : null}
        <View style={[styles.line, { marginTop: 4 }]}><Text style={styles.total}>Total</Text><Text style={styles.total}>{formatINR(cart.total)}</Text></View>
        {cart.advance > 0 ? <Small style={{ color: colors.primary, marginBottom: 8 }}>Or book with just {formatINR(cart.advance)} advance at checkout</Small> : null}
        <Button title="Proceed to checkout" variant="accent" size="lg" onPress={() => router.push({ pathname: '/checkout', params: { mode: 'cart' } })} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  item: { flexDirection: 'row', gap: space.md, padding: space.md },
  img: { width: 88, height: 88, borderRadius: radius.md },
  name: { fontSize: 14, fontWeight: '700', color: colors.ink },
  price: { fontSize: 16, fontWeight: '800', color: colors.ink },
  mrp: { fontSize: 12, color: colors.muted, textDecorationLine: 'line-through' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: space.sm },
  remove: { color: colors.muted, fontWeight: '700', fontSize: 13 },
  summary: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: colors.white, padding: space.lg, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line, gap: 2 },
  line: { flexDirection: 'row', justifyContent: 'space-between' },
  total: { fontSize: 17, fontWeight: '800', color: colors.ink },
});
