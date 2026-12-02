import { Ionicons } from '@react-native-vector-icons/ionicons/static';
import { router, useParams } from '../navigation/router';
import { StyleSheet, Text, View } from 'react-native';
import { Button, Card, H1, Small } from '../components/ui';
import { useWhatsApp } from '../hooks/useWhatsApp';
import { formatINR } from '../lib/format';
import { colors, space } from '../theme';

export default function OrderSuccess() {
  const { id, total, paid, method } = useParams<{ id: string; total?: string; paid?: string; method?: string }>();
  const wa = useWhatsApp();
  const t = Number(total) || 0;
  const p = Number(paid) || 0;
  return (
    <View style={styles.wrap}>
      <View style={styles.icon}><Ionicons name="checkmark" size={44} color={colors.white} /></View>
      <H1 style={{ textAlign: 'center', marginTop: space.lg }}>Order placed!</H1>
      <Small style={{ textAlign: 'center', color: colors.muted, marginTop: 6 }}>Thank you for choosing Right Human. Our team will call you to confirm delivery and setup.</Small>
      <Card style={{ alignSelf: 'stretch', marginTop: space.xl, gap: 8 }}>
        <Row label="Order ID" value={`#${id}`} />
        {t ? <Row label="Order total" value={formatINR(t)} /> : null}
        {method === 'wallet' ? <Row label="Paid from wallet" value={formatINR(t)} /> : p ? <Row label="Paid online" value={formatINR(p)} /> : null}
        {method === 'advance' && t > p ? <Row label="Pay on delivery" value={formatINR(t - p)} /> : null}
      </Card>
      <View style={{ alignSelf: 'stretch', gap: space.md, marginTop: space.xl }}>
        <Button title="View my orders" onPress={() => router.replace('/orders')} />
        <Button title="Continue shopping" variant="outline" onPress={() => router.dismissTo('/')} />
        <Button title="Get setup help on WhatsApp" variant="ghost" icon="logo-whatsapp" onPress={() => wa.open(`Hi Right Human, I just placed order #${id}. Please help me with setup.`)} />
      </View>
    </View>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      <Small style={{ color: colors.muted }}>{label}</Small>
      <Text style={{ fontWeight: '700', color: colors.ink }}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xl, backgroundColor: colors.surface },
  icon: { width: 84, height: 84, borderRadius: 42, backgroundColor: colors.success, alignItems: 'center', justifyContent: 'center' },
});
