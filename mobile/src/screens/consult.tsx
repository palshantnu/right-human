/** Talk to a business expert: WhatsApp with a pre-filled brief, call, or raise a ticket. */
import { Ionicons } from '@react-native-vector-icons/ionicons/static';
import { router } from '../navigation/router';
import { useEffect, useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, Card, Chip, Field, H2, Small } from '../components/ui';
import { brand, consultTopics } from '../data/content';
import { useWhatsApp } from '../hooks/useWhatsApp';
import * as api from '../lib/api';
import { useStore } from '../store/StoreProvider';
import { colors, radius, space } from '../theme';

export default function Consult() {
  const { user } = useStore();
  const wa = useWhatsApp();
  const [phone, setPhone] = useState(brand.phone.tel);
  const [topic, setTopic] = useState(consultTopics[0]);
  const [city, setCity] = useState('');
  const [budget, setBudget] = useState('');

  useEffect(() => {
    api.getCustomerCare().then((n) => n && setPhone(n)).catch(() => undefined);
  }, []);

  const message = [
    `Hi Right Human, I need help: ${topic}`,
    user?.name ? `Name: ${user.name}` : null,
    city ? `City: ${city}` : null,
    budget ? `Budget: ₹${budget}` : null,
  ].filter(Boolean).join('\n');

  return (
    <ScrollView style={{ backgroundColor: colors.surface }} contentContainerStyle={{ padding: space.lg, gap: space.lg }} keyboardShouldPersistTaps="handled">
      <View style={styles.hero}>
        <View style={styles.heroIcon}><Ionicons name="headset" size={30} color={colors.white} /></View>
        <H2 style={{ color: colors.white, marginTop: space.md }}>Free expert advice</H2>
        <Small style={{ color: '#ffe2d4', marginTop: 4 }}>Our business experts help you pick the right machine, plan your investment and set up production.</Small>
        <View style={styles.points}>
          {['Free, no obligation', 'Reply within working hours', 'Hindi & English'].map((p) => (
            <View key={p} style={styles.point}><Ionicons name="checkmark-circle" size={16} color="#ffc2a6" /><Text style={styles.pointText}>{p}</Text></View>
          ))}
        </View>
      </View>

      <Card>
        <Text style={styles.label}>What do you need help with?</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginBottom: space.lg }}>
          {consultTopics.map((t) => <Chip key={t} label={t} active={t === topic} onPress={() => setTopic(t)} />)}
        </View>
        <Field label="Your city (optional)" value={city} onChangeText={setCity} />
        <Field label="Budget in ₹ (optional)" value={budget} onChangeText={(v) => setBudget(v.replace(/\D/g, ''))} keyboardType="number-pad" />
        <Button title="Chat on WhatsApp" icon="logo-whatsapp" variant="whatsapp" size="lg" onPress={() => wa.open(message)} />
        <Button title="Call us" icon="call-outline" variant="outline" size="lg" style={{ marginTop: space.md }} onPress={() => Linking.openURL(`tel:${phone.replace(/[^\d+]/g, '')}`)} />
      </Card>

      <Card onPress={() => router.push('/support')} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <Ionicons name="ticket-outline" size={24} color={colors.primary} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: '700', color: colors.ink }}>Problem with an order?</Text>
          <Small style={{ color: colors.muted }}>Raise a support ticket</Small>
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.muted} />
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: colors.primary, borderRadius: radius.xl, padding: space.xl },
  heroIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  points: { marginTop: space.lg, gap: 6 },
  point: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pointText: { color: colors.white, fontWeight: '600', fontSize: 13 },
  label: { fontWeight: '700', color: colors.ink, marginBottom: space.sm },
});
