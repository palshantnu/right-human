/** Refer & Earn: only approved partners reach this screen (Account shows the row when the API returns data). */
import { Linking, RefreshControl, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { Badge, Button, Card, Empty, ErrorState, H2, Loading, Small } from '../components/ui';
import { useAsync } from '../hooks/useAsync';
import * as api from '../lib/api';
import { formatDate, formatINR } from '../lib/format';
import { useStore } from '../store/StoreProvider';
import { colors, radius, space } from '../theme';

const STATUS: Record<string, { label: string; tone: 'accent' | 'primary' | 'danger' | 'muted' }> = {
  pending: { label: 'On delivery', tone: 'muted' },
  earned: { label: 'Earned', tone: 'primary' },
  paid: { label: 'Paid', tone: 'accent' },
  cancelled: { label: 'Cancelled', tone: 'danger' },
};

export default function Refer() {
  const { user } = useStore();
  const { data, error, loading, refreshing, refresh, reload } = useAsync(() => api.getMyReferral(user?.user_id ?? 0), [user?.user_id]);

  if (loading) return <Loading />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return <Empty icon="people-outline" title="Refer & Earn is for Right Human partners" />;

  const message = `Start your own business with Right Human. Join with my link: ${data.ref_url}`;
  const t = data.totals;
  return (
    <ScrollView style={{ backgroundColor: colors.surface }} contentContainerStyle={{ padding: space.lg, gap: space.lg, paddingBottom: 40 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}>
      <Card style={{ gap: space.md }}>
        <H2>Your referral link</H2>
        <Small style={{ color: colors.muted }}>
          People who join with this link become your customers. You earn {data.commission_percent}% on every order once it is delivered.
        </Small>
        {!data.active ? <Small style={{ color: colors.danger, fontWeight: '700' }}>Your link is paused. Please contact Right Human.</Small> : null}
        <View style={styles.link}><Text selectable style={styles.linkText}>{data.ref_url}</Text></View>
        <Small style={{ color: colors.muted }}>Code: {data.ref_code} · Opens the Right Human app if installed, otherwise the website.</Small>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <Button title="WhatsApp" icon="logo-whatsapp" variant="whatsapp" size="sm" style={{ flex: 1 }} onPress={() => Linking.openURL(`whatsapp://send?text=${encodeURIComponent(message)}`).catch(() => Share.share({ message }))} />
          <Button title="Share" icon="share-social-outline" variant="outline" size="sm" style={{ flex: 1 }} onPress={() => Share.share({ message })} />
        </View>
      </Card>

      <View style={styles.grid}>
        {[
          ['People joined', String(t.customers)],
          ['Their purchases', formatINR(t.purchases)],
          ['Earned (to be paid)', formatINR(t.earned)],
          ['Paid to you', formatINR(t.paid)],
        ].map(([l, v]) => (
          <Card key={l} style={styles.stat}>
            <Small style={{ color: colors.muted }}>{l}</Small>
            <Text style={styles.statValue}>{v}</Text>
          </Card>
        ))}
      </View>
      {t.pending > 0 ? <Small style={{ color: colors.muted }}>{formatINR(t.pending)} more will be earned when the current orders are delivered.</Small> : null}

      <View>
        <Text style={styles.title}>Commission</Text>
        {data.commissions.length ? (
          <View style={styles.list}>
            {data.commissions.map((c, i) => {
              const s = STATUS[c.status_label] ?? STATUS.pending;
              return (
                <View key={c.id} style={[styles.row, i > 0 && styles.rowBorder]}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rowTitle}>Order #{c.order_number}</Text>
                    <Small style={{ color: colors.muted }}>{formatINR(c.order_amount)} · {c.percent}% · {formatDate(c.created_at)}</Small>
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 4 }}>
                    <Text style={styles.rowTitle}>{formatINR(c.amount)}</Text>
                    <Badge label={s.label} tone={s.tone} />
                  </View>
                </View>
              );
            })}
          </View>
        ) : (
          <Small style={{ color: colors.muted }}>No orders yet. Share your link to start earning.</Small>
        )}
      </View>

      <View>
        <Text style={styles.title}>People who joined</Text>
        {data.customers.length ? (
          <View style={styles.list}>
            {data.customers.map((c, i) => (
              <View key={`${c.phone}-${i}`} style={[styles.row, i > 0 && styles.rowBorder]}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle}>{c.name}</Text>
                  <Small style={{ color: colors.muted }}>{c.phone} · joined {formatDate(c.joined_at)}</Small>
                </View>
                <Small style={{ color: colors.text }}>{c.orders} orders · {formatINR(c.spent)}</Small>
              </View>
            ))}
          </View>
        ) : (
          <Small style={{ color: colors.muted }}>Nobody has joined with your link yet.</Small>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  link: { backgroundColor: colors.primarySoft, borderRadius: radius.md, padding: space.md, borderWidth: 1, borderColor: colors.primaryLine },
  linkText: { color: colors.primary, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  stat: { flexBasis: '47%', flexGrow: 1, gap: 4 },
  statValue: { fontSize: 18, fontWeight: '800', color: colors.ink },
  title: { fontSize: 12, fontWeight: '800', color: colors.muted, letterSpacing: 0.6, textTransform: 'uppercase', marginBottom: space.sm, marginLeft: 4 },
  list: { backgroundColor: colors.white, borderRadius: radius.lg, overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg },
  rowBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  rowTitle: { fontSize: 15, fontWeight: '700', color: colors.ink },
});
