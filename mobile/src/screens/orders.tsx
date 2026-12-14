/** orderdata/{user_id} + cancelorder/{id}; tracking link opens in-app (old ShowTrackingDetails). */
import { Ionicons } from '@react-native-vector-icons/ionicons/static';
import { router } from '../navigation/router';
import {
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AppImage } from '../components/AppImage';
import {
  Button,
  Card,
  Empty,
  ErrorState,
  Loading,
  Small,
} from '../components/ui';
import { useAsync } from '../hooks/useAsync';
import * as api from '../lib/api';
import { productImage, productPdf } from '../lib/assets';
import { downloadPdf } from '../lib/files';
import { formatDate, formatINR } from '../lib/format';
import type { OrderRow } from '../lib/types';
import { useStore } from '../store/StoreProvider';
import { colors, radius, space } from '../theme';
import { WhatsAppFab } from '../components/WhatsAppFab';

const STEPS = [
  { status: 1, label: 'Placed' },
  { status: 2, label: 'Ready' },
  { status: 3, label: 'Dispatched' },
  { status: 5, label: 'Delivered' },
];
const rank = (s: number) =>
  s === 5 ? 4 : s === 3 ? 3 : s === 2 ? 2 : s === 1 ? 1 : 0;

export default function Orders() {
  const { userId, notify } = useStore();
  const q = useAsync(
    () => (userId ? api.getOrders(userId) : Promise.resolve([] as OrderRow[])),
    [userId],
  );

  if (!userId)
    return (
      <Empty
        icon="receipt-outline"
        title="Login to see your orders"
        action="Login"
        onAction={() => router.push('/login')}
      />
    );
  if (q.loading && !q.data) return <Loading />;
  if (q.error && !q.data)
    return <ErrorState message={q.error} onRetry={q.reload} />;

  const cancel = (o: OrderRow) =>
    Alert.alert('Cancel this order?', o.product_name, [
      { text: 'Keep order', style: 'cancel' },
      {
        text: 'Cancel order',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.cancelOrder(o.id);
            notify('success', 'Order cancelled');
            q.reload();
          } catch (e) {
            notify(
              'error',
              e instanceof Error ? e.message : 'Could not cancel',
            );
          }
        },
      },
    ]);

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        data={q.data ?? []}
        keyExtractor={o => `${o.id}`}
        style={{ backgroundColor: colors.surface }}
        contentContainerStyle={{
          padding: space.lg,
          gap: space.md,
          flexGrow: 1,
        }}
        refreshControl={
          <RefreshControl
            refreshing={q.refreshing}
            onRefresh={q.refresh}
            tintColor={colors.primary}
          />
        }
        ListEmptyComponent={
          <Empty
            icon="receipt-outline"
            title="No orders yet"
            text="Your orders will show here."
            action="Start shopping"
            onAction={() => router.navigate('/')}
          />
        }
        renderItem={({ item: o }) => {
          const cancelled = o.status === 4;
          const r = rank(o.status);
          return (
            <Card style={{ padding: space.md }}>
              <View style={styles.top}>
                <Small style={{ color: colors.muted }}>
                  Invoice {o.invoice_number || `#${o.order_id}`}
                  {o.created_at ? ` · ${formatDate(o.created_at)}` : ''}
                </Small>
                <View
                  style={[
                    styles.pill,
                    {
                      backgroundColor: cancelled
                        ? colors.dangerSoft
                        : colors.primarySoft,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.pillText,
                      { color: cancelled ? colors.danger : colors.primary },
                    ]}
                  >
                    {api.ORDER_STATUS[o.status] ?? 'Pending'}
                  </Text>
                </View>
              </View>
              <Pressable
                onPress={() => router.push(`/product/${o.variant_id}`)}
                style={styles.row}
              >
                <AppImage
                  uri={productImage(o.image)}
                  style={styles.img}
                  label={o.product_name}
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.name} numberOfLines={2}>
                    {o.product_name}
                  </Text>
                  <Small style={{ color: colors.muted }}>
                    Qty {o.quantity} · {formatINR(o.unit_price * o.quantity)}
                  </Small>
                  {o.partial_amount > 0 ? (
                    <Small style={{ color: colors.primary }}>
                      Paid {formatINR(o.partial_amount)} · Due on delivery{' '}
                      {formatINR(o.remaining_amount)}
                    </Small>
                  ) : null}
                </View>
              </Pressable>

              {!cancelled ? (
                <View style={styles.track}>
                  {STEPS.map((s, i) => {
                    const done = r >= i + 1;
                    return (
                      <View key={s.label} style={styles.step}>
                        <View
                          style={[
                            styles.stepDot,
                            done && {
                              backgroundColor: colors.primary,
                              borderColor: colors.primary,
                            },
                          ]}
                        >
                          {done ? (
                            <Ionicons
                              name="checkmark"
                              size={11}
                              color={colors.white}
                            />
                          ) : null}
                        </View>
                        <Text
                          style={[
                            styles.stepText,
                            done && {
                              color: colors.primary,
                              fontWeight: '700',
                            },
                          ]}
                        >
                          {s.label}
                        </Text>
                        {i < STEPS.length - 1 ? (
                          <View
                            style={[
                              styles.stepLine,
                              r >= i + 2 && { backgroundColor: colors.primary },
                            ]}
                          />
                        ) : null}
                      </View>
                    );
                  })}
                </View>
              ) : null}

              <View style={styles.actions}>
                {o.status >= 2 && o.track_link ? (
                  <Button
                    title="Track"
                    size="sm"
                    icon="navigate-outline"
                    onPress={() =>
                      router.push({
                        pathname: '/web',
                        params: { url: o.track_link!, title: 'Track order' },
                      })
                    }
                  />
                ) : null}
                {o.pdf ? (
                  <Button
                    title="Download PDF"
                    size="sm"
                    variant="outline"
                    icon="download-outline"
                    onPress={() => downloadPdf(productPdf(o.pdf)!, o.product_name).then((msg) => { if (msg) Alert.alert('PDF', msg); })}
                  />
                ) : null}
                {[0, 1, 2].includes(o.status) ? (
                  <Button
                    title="Cancel"
                    size="sm"
                    variant="ghost"
                    onPress={() => cancel(o)}
                  />
                ) : null}
                <Button
                  title="Help"
                  size="sm"
                  variant="ghost"
                  icon="help-circle-outline"
                  onPress={() =>
                    router.push({
                      pathname: '/support',
                      params: { order: o.invoice_number || String(o.order_id) },
                    })
                  }
                />
              </View>
            </Card>
          );
        }}
      />
      <WhatsAppFab
        message={q.data?.length ? 'Hi, I need help with my order.' : undefined}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  top: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  pill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill },
  pillText: { fontSize: 11, fontWeight: '800' },
  row: {
    flexDirection: 'row',
    gap: space.md,
    marginTop: space.md,
    alignItems: 'center',
  },
  img: { width: 72, height: 72, borderRadius: radius.md },
  name: { fontSize: 14, fontWeight: '700', color: colors.ink },
  track: { flexDirection: 'row', marginTop: space.lg },
  step: { flex: 1, alignItems: 'center' },
  stepDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.line,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  stepText: { fontSize: 10, color: colors.muted, marginTop: 4 },
  stepLine: {
    position: 'absolute',
    top: 9,
    left: '50%',
    right: '-50%',
    height: 2,
    backgroundColor: colors.line,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.sm,
    marginTop: space.md,
  },
});
