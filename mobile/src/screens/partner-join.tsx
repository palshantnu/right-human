/** Partner invite form in the app (same as the website's /partner/join/{code}). */
import { Ionicons } from '@react-native-vector-icons/ionicons/static';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, Card, Empty, ErrorState, Field, H2, Loading, Small } from '../components/ui';
import { useAsync } from '../hooks/useAsync';
import * as api from '../lib/api';
import { ApiError } from '../lib/api';
import { useT } from '../lib/i18n';
import { router, useParams } from '../navigation/router';
import { colors, radius, space } from '../theme';
import { useKeyboardPadding } from '../hooks/useKeyboardPadding';

type Form = { name: string; phone: string; email: string; city: string; state: string; occupation: string; message: string };

export default function PartnerJoin() {
  const kb = useKeyboardPadding();
  const { code = '' } = useParams<{ code: string }>();
  const t = useT();
  const q = useAsync(() => api.getPartnerInvite(code), [code]);
  const [form, setForm] = useState<Form | null>(null);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  if (q.loading) return <Loading />;
  if (q.error) return <ErrorState message={q.error} onRetry={q.reload} />;
  const inv = q.data;
  if (!inv?.valid) return <Empty icon="link-outline" title={inv?.message ?? 'This invite link is not valid any more.'} text="Ask your Right Human staff for a new link." action="Go to Home" onAction={() => router.navigate('/')} />;
  const f = form ?? { name: inv.name ?? '', phone: '', email: '', city: '', state: '', occupation: '', message: '' };
  const set = (k: keyof Form) => (v: string) => setForm({ ...f, [k]: k === 'phone' ? v.replace(/\D/g, '').slice(0, 10) : v });
  const err = (k: string) => errors[k]?.[0] ?? null;

  if (done) {
    return (
      <View style={styles.done}>
        <View style={styles.doneIcon}>
          <Ionicons name="checkmark" size={40} color={colors.white} />
        </View>
        <H2 style={{ textAlign: 'center' }}>{done}</H2>
        <Small style={{ textAlign: 'center', color: colors.muted }}>Our team will check your request. Once approved, you will see Refer & Earn in your Account.</Small>
        <Button title="Go to Home" onPress={() => router.navigate('/')} />
      </View>
    );
  }

  async function submit() {
    setBusy(true);
    setErrors({});
    try {
      setDone(await api.applyPartner(code, f));
    } catch (e) {
      if (e instanceof ApiError && Object.keys(e.errors).length) setErrors(e.errors);
      else setErrors({ form: [(e as Error).message] });
    } finally {
      setBusy(false);
    }
  }

  return (
    <View ref={kb.ref} style={{ flex: 1, backgroundColor: colors.surface, paddingBottom: kb.padding }}>
      <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.lg, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          <Ionicons name="people" size={28} color={colors.white} />
          <Text style={styles.heroTitle}>{inv.name ? `${t('Hi')} ${inv.name.split(' ')[0]}!` : t('Become a Right Human partner')}</Text>
          <Text style={styles.heroText}>
            {inv.staff_name ? `${inv.staff_name} ${t('invited you to join as a partner.')} ` : ''}
            {t('Share your link and earn commission on every order from people you bring.')}
          </Text>
        </View>
        <Card>
          <Field label="Full name" value={f.name} onChangeText={set('name')} error={err('name')} autoComplete="name" />
          <Field label="Mobile number" value={f.phone} onChangeText={set('phone')} error={err('phone')} keyboardType="number-pad" maxLength={10} placeholder={inv.phone_hint ? `${t('Registered number')} ${inv.phone_hint}` : undefined} />
          <Field label="Email (optional)" value={f.email} onChangeText={set('email')} error={err('email')} keyboardType="email-address" autoCapitalize="none" />
          <Field label="City" value={f.city} onChangeText={set('city')} error={err('city')} />
          <Field label="State (optional)" value={f.state} onChangeText={set('state')} />
          <Field label="What do you do? (optional)" value={f.occupation} onChangeText={set('occupation')} placeholder="e.g. shop owner, student, agent" />
          <Field label="Message (optional)" value={f.message} onChangeText={set('message')} multiline maxLength={1000} />
          {err('form') ? <Text style={styles.formErr}>{err('form')}</Text> : null}
          <Button title="Send request" onPress={submit} loading={busy} full />
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: colors.primary, borderRadius: radius.xl, padding: space.xl, gap: space.sm },
  heroTitle: { color: colors.white, fontSize: 22, fontWeight: '800' },
  heroText: { color: 'rgba(255,255,255,0.9)', fontSize: 14, lineHeight: 20 },
  formErr: { color: colors.danger, marginBottom: space.md },
  done: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xl, gap: space.lg, backgroundColor: colors.white },
  doneIcon: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.success, alignItems: 'center', justifyContent: 'center' },
});
