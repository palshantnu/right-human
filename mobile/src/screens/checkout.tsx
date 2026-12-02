/**
 * Checkout for the cart (checkoutcart / checkoutcartonline / checkoutcartwallet) and buy now
 * (buynow_caseondelivery / buynow_online). Same flow and request bodies as the old app:
 *   full    → pay the full amount online, then *online endpoint
 *   advance → pay the advance online, rest cash on delivery, then *cod endpoint with advance_amount
 *   wallet  → cart only, paid from wallet balance
 */
import { Ionicons } from '@react-native-vector-icons/ionicons/static';
import { router, useParams } from '../navigation/router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AddressForm, addressLine } from '../components/AddressForm';
import { AppImage } from '../components/AppImage';
import { RazorpaySheet, type RazorpayOptions, type RazorpayResult } from '../components/RazorpaySheet';
import { Button, Card, ErrorState, H3, Loading, Small } from '../components/ui';
import * as api from '../lib/api';
import { productImage } from '../lib/assets';
import { authStorage } from '../lib/auth-storage';
import { config } from '../lib/config';
import { formatINR } from '../lib/format';
import type { LegacyAddress } from '../lib/types';
import { useStore } from '../store/StoreProvider';
import { colors, radius, space } from '../theme';

type Method = 'full' | 'advance' | 'wallet';
type Line = { variant_id: number; product_id: number; name: string; image: string | null; quantity: number; price: number; advance: number };

export default function Checkout() {
  const params = useParams<{ mode?: string; variant?: string; product?: string }>();
  const mode = params.mode === 'direct' ? 'direct' : 'cart';
  const { ready, user, userId, cart, refreshCart, notify } = useStore();
  const insets = useSafeAreaInsets();

  const [lines, setLines] = useState<Line[] | null>(null);
  const [gatewayKey, setGatewayKey] = useState<string>(config.razorpayKey);
  const [address, setAddress] = useState<LegacyAddress | null>(null);
  const [editing, setEditing] = useState(false);
  const [method, setMethod] = useState<Method>('advance');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pay, setPay] = useState<RazorpayOptions | null>(null);

  const loadAddress = useCallback(async () => {
    if (!userId) return;
    const a = await api.getAddress(userId).catch(() => null);
    setAddress(a);
    setEditing(!a);
  }, [userId]);

  useEffect(() => {
    if (!ready) return;
    if (!userId) {
      router.replace({ pathname: '/login', params: { redirect: '/cart' } });
      return;
    }
    loadAddress();
    (async () => {
      try {
        if (mode === 'direct') {
          const ids = { variant_id: Number(params.variant), product_id: Number(params.product) };
          const [summary, detail] = await Promise.all([api.buyNowSummary(userId, ids), api.getProduct(ids.variant_id, userId)]);
          if (!summary.inStock || !summary.product) throw new Error(summary.message || 'This product is out of stock');
          if (summary.gatewayKey) setGatewayKey(summary.gatewayKey);
          const advance = detail?.product.advance_amount ?? 0;
          setLines([{ ...ids, name: detail?.product.name || summary.product.name, image: summary.product.image, quantity: 1, price: summary.product.price, advance }]);
          setMethod(advance > 0 ? 'advance' : 'full');
        } else {
          await refreshCart();
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Could not load checkout');
      }
    })();
  }, [ready, userId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (mode !== 'cart') return;
    const l = cart.items.map((i) => ({ variant_id: i.variant_id, product_id: i.product_id, name: i.name, image: i.image, quantity: i.quantity, price: i.price, advance: i.advance_amount }));
    setLines(l);
    if (cart.advance <= 0) setMethod((m) => (m === 'advance' ? 'full' : m));
  }, [mode, cart]);

  if (error && !lines) return <ErrorState message={error} onRetry={() => router.back()} />;
  if (!lines || !userId) return <Loading label="Loading checkout…" />;
  if (!lines.length) return <ErrorState message="Your cart is empty." />;

  const total = lines.reduce((s, l) => s + l.price * l.quantity, 0);
  const advance = lines.reduce((s, l) => s + l.advance * l.quantity, 0);
  const payNow = method === 'full' ? total : method === 'advance' ? advance : 0;

  const options: { id: Method; title: string; text: string; show: boolean; icon: 'flash' | 'card' | 'wallet' }[] = [
    { id: 'advance', title: `Pay ${formatINR(advance)} advance now`, text: `Rest ${formatINR(total - advance)} cash on delivery`, show: advance > 0 && advance < total, icon: 'flash' },
    { id: 'full', title: 'Pay full amount online', text: `${formatINR(total)} via UPI, card or net banking`, show: true, icon: 'card' },
    { id: 'wallet', title: 'Pay from wallet', text: 'Use your Right Human wallet balance', show: mode === 'cart', icon: 'wallet' },
  ];

  async function placeOrder(razorpayId: string) {
    if (!address || !userId) return;
    const staffId = await authStorage.getStaff();
    let orderId: number;
    if (mode === 'direct') {
      const body = { userId, address, product: lines![0], razorpayId, staffId };
      orderId = method === 'full' ? await api.buyNowOnline(body) : await api.buyNowCod(body, lines![0].advance);
    } else if (method === 'wallet') {
      orderId = await api.checkoutCartWallet(userId, address);
    } else {
      orderId = method === 'full' ? await api.checkoutCartOnline(userId, address, razorpayId) : await api.checkoutCartCod(userId, address, advance, razorpayId);
    }
    if (mode === 'cart') await refreshCart().catch(() => undefined);
    router.replace({ pathname: '/order-success', params: { id: String(orderId), total: String(total), paid: String(payNow), method } });
  }

  async function submit() {
    setError(null);
    if (!address) {
      setEditing(true);
      setError('Please add your delivery address.');
      return;
    }
    setBusy(true);
    if (method === 'wallet') {
      try {
        await placeOrder('');
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Order failed');
      } finally {
        setBusy(false);
      }
      return;
    }
    setPay({
      key: gatewayKey,
      amount: payNow,
      description: method === 'advance' ? 'Advance payment' : 'Order payment',
      prefill: { name: user?.name ?? address.user_name, email: user?.email ?? address.user_mail, contact: user?.phone ?? address.user_phone },
    });
  }

  const abandon = () => {
    if (!userId) return;
    if (mode === 'direct') api.directOrderCancel(userId, lines[0].product_id);
    else api.cartOrderCancel(userId);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.lg, paddingBottom: 160 }} keyboardShouldPersistTaps="handled">
        <Card>
          <View style={styles.head}>
            <H3>1. Delivery address</H3>
            {address && !editing ? <Button title="Change" size="sm" variant="ghost" onPress={() => setEditing(true)} /> : null}
          </View>
          {editing ? (
            <AddressForm
              userId={userId}
              initial={address}
              onSaved={async () => {
                notify('success', 'Address saved');
                await loadAddress();
              }}
              onCancel={address ? () => setEditing(false) : undefined}
            />
          ) : address ? (
            <View style={{ flexDirection: 'row', gap: space.md }}>
              <Ionicons name="location" size={20} color={colors.primary} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '700', color: colors.ink }}>{address.user_name} · {address.user_phone}</Text>
                <Small style={{ color: colors.muted, marginTop: 2 }}>{addressLine(address)}</Small>
              </View>
            </View>
          ) : null}
        </Card>

        <Card>
          <H3>2. Payment</H3>
          <View style={{ gap: space.sm, marginTop: space.md }}>
            {options.filter((o) => o.show).map((o) => {
              const active = method === o.id;
              return (
                <Pressable key={o.id} onPress={() => setMethod(o.id)} accessibilityRole="radio" accessibilityState={{ checked: active }} style={[styles.option, active && styles.optionActive]}>
                  <Ionicons name={active ? 'radio-button-on' : 'radio-button-off'} size={20} color={active ? colors.primary : colors.muted} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontWeight: '700', color: colors.ink }}>{o.title}</Text>
                    <Small style={{ color: colors.muted }}>{o.text}</Small>
                  </View>
                  <Ionicons name={o.icon} size={18} color={colors.primary} />
                </Pressable>
              );
            })}
          </View>
        </Card>

        <Card>
          <H3>Order summary</H3>
          {lines.map((l) => (
            <View key={l.variant_id} style={styles.line}>
              <AppImage uri={productImage(l.image)} style={styles.thumb} />
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.ink, fontWeight: '600' }} numberOfLines={2}>{l.name}</Text>
                <Small style={{ color: colors.muted }}>Qty {l.quantity}</Small>
              </View>
              <Text style={{ fontWeight: '700', color: colors.ink }}>{formatINR(l.price * l.quantity)}</Text>
            </View>
          ))}
          <View style={styles.sumRow}><Text style={styles.sumTotal}>Order total</Text><Text style={styles.sumTotal}>{formatINR(total)}</Text></View>
          {method === 'advance' ? (
            <>
              <View style={styles.sumRow}><Small style={{ color: colors.accentDark, fontWeight: '700' }}>Pay now</Small><Small style={{ color: colors.accentDark, fontWeight: '700' }}>{formatINR(advance)}</Small></View>
              <View style={styles.sumRow}><Small>Pay on delivery</Small><Small>{formatINR(total - advance)}</Small></View>
            </>
          ) : null}
        </Card>
        {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}
      </ScrollView>

      <View style={[styles.bar, { paddingBottom: insets.bottom + 12 }]}>
        <View style={{ flex: 1 }}>
          <Small style={{ color: colors.muted }}>{method === 'wallet' ? 'From wallet' : 'Pay now'}</Small>
          <Text style={styles.sumTotal}>{formatINR(method === 'wallet' ? total : payNow)}</Text>
        </View>
        <Button title={method === 'wallet' ? 'Place order' : 'Pay & place order'} variant="accent" size="lg" loading={busy} disabled={editing} onPress={submit} style={{ flex: 1.4 }} />
      </View>

      <RazorpaySheet
        visible={!!pay}
        options={pay}
        onSuccess={async (r: RazorpayResult) => {
          setPay(null);
          try {
            await placeOrder(r.razorpay_order_id || r.razorpay_payment_id);
          } catch (e) {
            setError(`Payment received (id ${r.razorpay_payment_id}) but the order could not be saved: ${e instanceof Error ? e.message : ''}. Please contact support.`);
          } finally {
            setBusy(false);
          }
        }}
        onFailure={(m) => {
          setPay(null);
          setBusy(false);
          setError(m);
          abandon();
        }}
        onClose={() => {
          setPay(null);
          setBusy(false);
          abandon();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: space.md },
  option: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line },
  optionActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  line: { flexDirection: 'row', alignItems: 'center', gap: space.md, marginTop: space.md },
  thumb: { width: 52, height: 52, borderRadius: radius.sm },
  sumRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: space.sm },
  sumTotal: { fontSize: 17, fontWeight: '800', color: colors.ink },
  error: { color: colors.danger, backgroundColor: colors.dangerSoft, padding: space.md, borderRadius: radius.md, fontSize: 13 },
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: colors.white, paddingHorizontal: space.lg, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
});
