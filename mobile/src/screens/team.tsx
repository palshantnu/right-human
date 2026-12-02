import { router } from '../navigation/router';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Button, Card, Empty, ErrorState, H3, Loading, Small } from '../components/ui';
import { useAsync } from '../hooks/useAsync';
import * as api from '../lib/api';
import { formatINR } from '../lib/format';
import { useStore } from '../store/StoreProvider';
import { colors, radius, space } from '../theme';

/** mlmlist/{id}: wallet, team members and pairs (old Dashboard / Memberlist) */
export default function Team() {
  const { userId } = useStore();
  const q = useAsync(() => (userId ? api.getTeam(userId) : Promise.reject(new Error('Login first'))), [userId]);
  if (!userId) return <Empty title="Login first" action="Login" onAction={() => router.push('/login')} />;
  if (q.loading && !q.data) return <Loading />;
  if (q.error || !q.data) return <ErrorState message={q.error ?? ''} onRetry={q.reload} />;
  const t = q.data;
  const stats = [
    { label: 'Wallet', value: formatINR(t.wallet) },
    { label: 'Total purchase', value: formatINR(t.spend) },
    { label: 'Orders', value: String(t.orders) },
    { label: 'Team members', value: String(t.totalMembers) },
    { label: 'Pairs', value: String(t.pairs) },
    { label: 'Wishlist', value: String(t.wishlist) },
  ];
  return (
    <FlatList
      data={t.members}
      keyExtractor={(m) => `${m.id}`}
      style={{ backgroundColor: colors.surface }}
      contentContainerStyle={{ padding: space.lg, gap: space.sm }}
      refreshControl={<RefreshControl refreshing={q.refreshing} onRefresh={q.refresh} tintColor={colors.primary} />}
      ListHeaderComponent={
        <View style={{ gap: space.md, marginBottom: space.md }}>
          <View style={styles.grid}>
            {stats.map((s) => (
              <View key={s.label} style={styles.stat}>
                <Small style={{ color: colors.muted }}>{s.label}</Small>
                <Text style={styles.statValue}>{s.value}</Text>
              </View>
            ))}
          </View>
          {t.referral ? (
            <Card style={{ backgroundColor: colors.primarySoft }}>
              <Small style={{ color: colors.primaryDark }}>Your referral ID</Small>
              <Text style={[styles.statValue, { color: colors.primary }]}>{t.referral}</Text>
            </Card>
          ) : null}
          <View style={{ flexDirection: 'row', gap: space.md }}>
            <Button title="Add member" icon="person-add-outline" style={{ flex: 1 }} onPress={() => router.push('/add-member')} />
            <Button title="Withdraw" icon="cash-outline" variant="outline" style={{ flex: 1 }} onPress={() => router.push('/wallet')} />
          </View>
          <H3>My team</H3>
        </View>
      }
      ListEmptyComponent={<Small style={{ color: colors.muted }}>No team members yet.</Small>}
      renderItem={({ item }) => (
        <View style={styles.member}>
          <View style={styles.avatar}><Text style={{ color: colors.white, fontWeight: '800' }}>{(item.name ?? 'M').slice(0, 1).toUpperCase()}</Text></View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: '700', color: colors.ink }}>{item.name || 'Member'}</Text>
            {item.phone ? <Small style={{ color: colors.muted }}>{item.phone}</Small> : null}
          </View>
          <Text style={{ fontWeight: '700', color: item.activate === 1 ? colors.success : colors.muted }}>{item.activate === 1 ? 'Active' : 'Inactive'}</Text>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  stat: { width: '31.5%', backgroundColor: colors.white, borderRadius: radius.md, padding: space.md, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  statValue: { fontSize: 17, fontWeight: '800', color: colors.ink, marginTop: 2 },
  member: { flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: colors.white, padding: space.md, borderRadius: radius.md },
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
});
