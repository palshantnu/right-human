import { router } from '../navigation/router';
import { useEffect, useState } from 'react';
import { Ionicons } from '@react-native-vector-icons/ionicons/static';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppImage } from '../components/AppImage';
import { QtyStepper } from '../components/QtyStepper';
import { Button, Empty, Small } from '../components/ui';
import { useT } from '../lib/i18n';
import { productImage } from '../lib/assets';
import { formatINR } from '../lib/format';
import { useStore } from '../store/StoreProvider';
import { colors, radius, shadowUp, space } from '../theme';
import { WhatsAppFab } from '../components/WhatsAppFab';

/** cartData/{user_id} with + / − / remove (addqtytocart, removeqtycart, removefromcart) */
export default function CartScreen() {
  const { userId, cart, refreshCart, changeQty, removeFromCart } = useStore();
  const insets = useSafeAreaInsets();
  const t = useT();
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

  const savings = cart.items.reduce((s, i) => s + Math.max(0, i.mrp - i.price) * i.quantity, 0);
  const mrpTotal = cart.items.reduce((s, i) => s + Math.max(i.mrp, i.price) * i.quantity, 0);

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <FlatList
        data={cart.items}
        keyExtractor={(i) => `${i.variant_id}`}
        contentContainerStyle={{ paddingBottom: 110 + insets.bottom }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await refreshCart().catch(() => undefined); setRefreshing(false); }} tintColor={colors.primary} />}
        ListHeaderComponent={
          savings > 0 ? (
            <View style={styles.saveBanner}>
              <Ionicons name="pricetags" size={16} color={colors.success} />
              <Text style={styles.saveBannerText}>{t('You are saving')} {formatINR(savings)} {t('on this order')}</Text>
            </View>
          ) : undefined
        }
        renderItem={({ item }) => {
          const off = item.mrp > item.price ? Math.round(((item.mrp - item.price) / item.mrp) * 100) : 0;
          return (
            <View style={styles.item}>
              <View style={{ flexDirection: 'row', gap: space.md }}>
                <View style={{ alignItems: 'center', gap: space.sm }}>
                  <Pressable onPress={() => router.push(`/product/${item.variant_id}`)} style={styles.imgWrap}>
                    <AppImage uri={productImage(item.image)} style={styles.img} label={item.name} />
                  </Pressable>
                  <QtyStepper
                    value={item.quantity}
                    disabled={busy === item.variant_id}
                    onInc={() => run(item.variant_id, () => changeQty(item, 'inc'))}
                    onDec={() => run(item.variant_id, () => changeQty(item, 'dec'))}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name} numberOfLines={2}>{t(item.name)}</Text>
                  <View style={styles.priceRow}>
                    {off ? <Text style={styles.off}>↓{off}%</Text> : null}
                    {off ? <Text style={styles.mrp}>{formatINR(item.mrp)}</Text> : null}
                    <Text style={styles.price}>{formatINR(item.price)}</Text>
                  </View>
                  {item.advance_amount > 0 ? <Text style={styles.advanceNote}>{t('Book at')} {formatINR(item.advance_amount)} {t('each')}, {t('rest on delivery')}</Text> : null}
                  <View style={styles.delivery}>
                    <Ionicons name="car-outline" size={14} color={colors.success} />
                    <Text style={styles.deliveryText}>{t('Pan-India delivery')} · {t('Free setup training')}</Text>
                  </View>
                </View>
              </View>
              <View style={styles.actions}>
                <Pressable onPress={() => run(item.variant_id, () => removeFromCart(item))} style={styles.action} accessibilityRole="button" accessibilityLabel={`Remove ${item.name}`}>
                  {busy === item.variant_id ? <ActivityIndicator size="small" color={colors.muted} /> : <Ionicons name="trash-outline" size={16} color={colors.text} />}
                  <Text style={styles.actionText}>{t('Remove')}</Text>
                </Pressable>
                <View style={styles.actionDivider} />
                <Pressable onPress={() => router.push(`/product/${item.variant_id}`)} style={styles.action} accessibilityRole="button">
                  <Ionicons name="eye-outline" size={16} color={colors.text} />
                  <Text style={styles.actionText}>{t('View details')}</Text>
                </Pressable>
              </View>
            </View>
          );
        }}
        ListFooterComponent={
          <View style={styles.details}>
            <Text style={styles.detailsTitle}>{t('Price details')}</Text>
            <View style={styles.line}><Text style={styles.lineText}>{t('Price')} ({cart.count} {t('items')})</Text><Text style={styles.lineText}>{formatINR(mrpTotal)}</Text></View>
            {savings > 0 ? <View style={styles.line}><Text style={styles.lineText}>{t('Discount')}</Text><Text style={[styles.lineText, { color: colors.success }]}>− {formatINR(savings)}</Text></View> : null}
            {cart.shipping > 0 ? <View style={styles.line}><Text style={styles.lineText}>{t('Delivery')}</Text><Text style={styles.lineText}>{formatINR(cart.shipping)}</Text></View> : null}
            <View style={[styles.line, styles.totalLine]}><Text style={styles.total}>{t('Total amount')}</Text><Text style={styles.total}>{formatINR(cart.total)}</Text></View>
            {cart.advance > 0 ? <Text style={styles.advanceBox}>{t('Or book with just')} {formatINR(cart.advance)} {t('advance at checkout, pay the rest on delivery')}</Text> : null}
            {savings > 0 ? <Text style={styles.saveNote}>{t('You will save')} {formatINR(savings)} {t('on this order')}</Text> : null}
            <View style={styles.secure}>
              <Ionicons name="shield-checkmark" size={18} color={colors.muted} />
              <Text style={styles.secureText}>{t('Safe and secure payments. 100% genuine machines.')}</Text>
            </View>
          </View>
        }
      />
      <View style={[styles.bar, { paddingBottom: insets.bottom + 10 }]}>
        <View style={{ flex: 1 }}>
          {savings > 0 ? <Text style={styles.barMrp}>{formatINR(mrpTotal)}</Text> : null}
          <Text style={styles.barTotal}>{formatINR(cart.total)}</Text>
        </View>
        <Button title="Place order" variant="primary" size="lg" style={{ flex: 1.2 }} onPress={() => router.push({ pathname: '/checkout', params: { mode: 'cart' } })} />
      </View>
      <WhatsAppFab bottom={insets.bottom + 84} />
    </View>
  );
}

const styles = StyleSheet.create({
  advanceNote: { marginTop: 3, fontSize: 12, color: colors.primary, fontWeight: '600' },
  advanceBox: { marginTop: space.md, fontSize: 13, color: colors.primaryDark, backgroundColor: colors.primarySoft, padding: space.md, borderRadius: radius.md, overflow: 'hidden' },
  saveBanner: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.successSoft, paddingHorizontal: space.lg, paddingVertical: 10 },
  saveBannerText: { flex: 1, color: colors.success, fontWeight: '700', fontSize: 13 },
  item: { backgroundColor: colors.white, marginTop: space.sm, paddingTop: space.lg, paddingHorizontal: space.lg },
  imgWrap: { width: 84, height: 84, borderRadius: radius.sm, overflow: 'hidden', backgroundColor: colors.well },
  img: { width: '100%', height: '100%' },
  name: { fontSize: 14, lineHeight: 20, fontWeight: '500', color: colors.ink },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6, marginTop: 6, flexWrap: 'wrap' },
  off: { fontSize: 14, fontWeight: '800', color: colors.success },
  mrp: { fontSize: 13, color: colors.muted, textDecorationLine: 'line-through' },
  price: { fontSize: 17, fontWeight: '800', color: colors.ink },
  delivery: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: space.sm },
  deliveryText: { fontSize: 12, color: colors.text, flex: 1 },
  actions: { flexDirection: 'row', marginTop: space.md, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line, marginHorizontal: -space.lg },
  action: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 46 },
  actionText: { fontSize: 13, fontWeight: '600', color: colors.text },
  actionDivider: { width: StyleSheet.hairlineWidth, backgroundColor: colors.line },
  details: { backgroundColor: colors.white, marginTop: space.sm, padding: space.lg },
  detailsTitle: { fontSize: 15, fontWeight: '800', color: colors.ink, marginBottom: space.md, letterSpacing: 0.2 },
  line: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  lineText: { fontSize: 14, color: colors.text },
  totalLine: { borderTopWidth: 1, borderStyle: 'dashed', borderColor: colors.line, marginTop: 6, paddingTop: 12 },
  total: { fontSize: 16, fontWeight: '800', color: colors.ink },
  saveNote: { marginTop: 8, color: colors.success, fontWeight: '700', fontSize: 13, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line, paddingTop: 10 },
  secure: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: space.lg },
  secureText: { flex: 1, fontSize: 12, color: colors.muted, fontWeight: '600' },
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: colors.white, paddingHorizontal: space.lg, paddingTop: 10, ...shadowUp },
  barMrp: { fontSize: 12, color: colors.muted, textDecorationLine: 'line-through' },
  barTotal: { fontSize: 19, fontWeight: '800', color: colors.ink },
});
