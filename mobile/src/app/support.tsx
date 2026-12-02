import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView } from 'react-native';
import { Button, Card, Empty, Field, Small } from '../components/ui';
import * as api from '../lib/api';
import { useStore } from '../store/StoreProvider';
import { colors, space } from '../theme';

/** ticketsupport (same fields as the old SupportTickets screen) */
export default function Support() {
  const { order } = useLocalSearchParams<{ order?: string }>();
  const { user, userId, notify } = useStore();
  const [f, setF] = useState({ name: user?.name ?? '', email: user?.email ?? '', mobile: user?.phone ?? '', order_number: order ?? '', description: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));
  if (!userId) return <Empty title="Login to raise a ticket" action="Login" onAction={() => router.push('/login')} />;

  async function submit() {
    const e: Record<string, string> = {};
    if (!f.name.trim()) e.name = 'Enter your name';
    if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = 'Enter a valid email';
    if (!f.mobile.trim()) e.mobile = 'Enter your mobile number';
    if (!f.order_number.trim()) e.order_number = 'Enter the order or invoice number';
    if (!f.description.trim()) e.description = 'Tell us what went wrong';
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      notify('success', await api.createTicket({ user_id: userId!, ...f }));
      router.back();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Could not create ticket');
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView style={{ backgroundColor: colors.surface }} contentContainerStyle={{ padding: space.lg }} keyboardShouldPersistTaps="handled">
      <Card>
        <Small style={{ color: colors.muted, marginBottom: space.md }}>Raise a ticket for an order. Our team replies within one working day.</Small>
        <Field label="Name" value={f.name} onChangeText={set('name')} error={errors.name} />
        <Field label="Email" value={f.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" error={errors.email} />
        <Field label="Mobile" value={f.mobile} onChangeText={set('mobile')} keyboardType="phone-pad" error={errors.mobile} />
        <Field label="Order / invoice number" value={f.order_number} onChangeText={set('order_number')} error={errors.order_number} />
        <Field label="How can we help?" value={f.description} onChangeText={set('description')} multiline error={errors.description} />
        <Button title="Submit ticket" onPress={submit} loading={busy} />
      </Card>
    </ScrollView>
  );
}
