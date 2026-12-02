import { router } from '../navigation/router';
import { useState } from 'react';
import { ScrollView } from 'react-native';
import { Button, Card, Field, Small } from '../components/ui';
import * as api from '../lib/api';
import { useStore } from '../store/StoreProvider';
import { colors, space } from '../theme';

/** mlmstore (multipart, same fields as the old Add Member screen) */
export default function AddMember() {
  const { user, userId, notify } = useStore();
  const [f, setF] = useState({ name: '', mobile: '', email: '', age: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));

  async function submit() {
    const e: Record<string, string> = {};
    if (!f.name.trim()) e.name = 'Enter the member name';
    if (!/^[0-9]{10}$/.test(f.mobile)) e.mobile = 'Enter a 10 digit mobile number';
    if (f.email && !/^\S+@\S+\.\S+$/.test(f.email)) e.email = 'Enter a valid email';
    setErrors(e);
    if (Object.keys(e).length || !userId) return;
    setBusy(true);
    try {
      await api.addMember(userId, user?.referral_id ?? null, f);
      notify('success', 'Member added');
      router.back();
    } catch (err) {
      setErrors({ mobile: err instanceof Error ? err.message : 'Could not add member' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView style={{ backgroundColor: colors.surface }} contentContainerStyle={{ padding: space.lg }} keyboardShouldPersistTaps="handled">
      <Card>
        <Field label="Full name" value={f.name} onChangeText={set('name')} error={errors.name} />
        <Field label="Mobile number" value={f.mobile} onChangeText={(v) => set('mobile')(v.replace(/\D/g, ''))} keyboardType="number-pad" maxLength={10} error={errors.mobile} />
        <Field label="Email (optional)" value={f.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" error={errors.email} />
        <Field label="Age (optional)" value={f.age} onChangeText={(v) => set('age')(v.replace(/\D/g, ''))} keyboardType="number-pad" maxLength={3} />
        <Small style={{ color: colors.muted, marginBottom: space.md }}>The member can log in with this mobile number using OTP.</Small>
        <Button title="Add member" onPress={submit} loading={busy} />
      </Card>
    </ScrollView>
  );
}
