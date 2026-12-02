import { Ionicons } from '@react-native-vector-icons/ionicons/static';
import { Linking, ScrollView, Text, View } from 'react-native';
import { Card, ErrorState, Loading, Small } from '../components/ui';
import { useAsync } from '../hooks/useAsync';
import { useWhatsApp } from '../hooks/useWhatsApp';
import * as api from '../lib/api';
import { colors, space } from '../theme';

/** contact (email, phone, address from the admin panel) */
export default function Contact() {
  const q = useAsync(() => api.getContact(), []);
  const wa = useWhatsApp();
  if (q.loading) return <Loading />;
  if (q.error || !q.data) return <ErrorState message={q.error ?? ''} onRetry={q.reload} />;
  const rows = [
    q.data.phone ? { icon: 'call-outline' as const, label: 'Phone', value: q.data.phone, onPress: () => Linking.openURL(`tel:${q.data!.phone!.replace(/[^\d+]/g, '')}`) } : null,
    { icon: 'logo-whatsapp' as const, label: 'WhatsApp', value: `+${wa.number}`, onPress: () => wa.open() },
    q.data.email ? { icon: 'mail-outline' as const, label: 'Email', value: q.data.email, onPress: () => Linking.openURL(`mailto:${q.data!.email}`) } : null,
    q.data.address ? { icon: 'location-outline' as const, label: 'Address', value: q.data.address, onPress: undefined } : null,
  ].filter(Boolean) as { icon: 'call-outline'; label: string; value: string; onPress?: () => void }[];
  return (
    <ScrollView style={{ backgroundColor: colors.surface }} contentContainerStyle={{ padding: space.lg, gap: space.md }}>
      {rows.map((r) => (
        <Card key={r.label} onPress={r.onPress} style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
          <Ionicons name={r.icon} size={22} color={colors.primary} />
          <View style={{ flex: 1 }}>
            <Small style={{ color: colors.muted }}>{r.label}</Small>
            <Text style={{ fontWeight: '700', color: colors.ink }}>{r.value}</Text>
          </View>
        </Card>
      ))}
    </ScrollView>
  );
}
