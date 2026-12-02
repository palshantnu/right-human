import { router } from '../navigation/router';
import { useEffect, useState } from 'react';
import { ScrollView } from 'react-native';
import { Button, Card, Empty, Field, Small } from '../components/ui';
import * as api from '../lib/api';
import { useStore } from '../store/StoreProvider';
import { colors, space } from '../theme';

/** userprofile { id } + update { id, name, email } */
export default function Profile() {
  const { user, userId, setUser, notify } = useStore();
  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;
    api.getProfile(userId).then((p) => {
      if (!p) return;
      setUser({ ...p, user_id: userId });
      setName(p.name ?? '');
      setEmail(p.email ?? '');
    }).catch(() => undefined);
  }, [userId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!userId || !user) return <Empty title="Login first" action="Login" onAction={() => router.push('/login')} />;

  async function save() {
    setError(null);
    if (!name.trim()) return setError('Enter your name');
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError('Enter a valid email');
    setBusy(true);
    try {
      await api.updateProfile(userId!, name.trim(), email.trim());
      setUser({ ...user!, name: name.trim(), email: email.trim() });
      notify('success', 'Profile updated');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not update profile');
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView style={{ backgroundColor: colors.surface }} contentContainerStyle={{ padding: space.lg }} keyboardShouldPersistTaps="handled">
      <Card>
        <Field label="Full name" value={name} onChangeText={setName} autoComplete="name" />
        <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" error={error} />
        <Field label="Mobile number" value={`+91 ${user.phone ?? ''}`} editable={false} />
        <Small style={{ color: colors.muted, marginBottom: space.md }}>Your mobile number is your login and can't be changed here.</Small>
        <Button title="Save changes" onPress={save} loading={busy} />
      </Card>
    </ScrollView>
  );
}
