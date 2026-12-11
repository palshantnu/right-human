/** OTP login: loginpostotp { phone } → verifyotppost { mobilenumber, otp, device_token } (same as the old app). */
import { Ionicons } from '@react-native-vector-icons/ionicons/static';
import { router, useParams } from '../navigation/router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Button, H1, Small } from '../components/ui';
import * as api from '../lib/api';
import { authStorage } from '../lib/auth-storage';
import { requestPushPermission, subscribeAllUsers } from '../lib/push';
import { useT } from '../lib/i18n';
import { useStore } from '../store/StoreProvider';
import { colors, radius, space } from '../theme';

export default function Login() {
  const { redirect } = useParams<{ redirect?: string }>();
  return (
    <LoginForm
      onDone={() => {
        if (router.canGoBack()) router.back();
        if (redirect && redirect !== '/login' && redirect.startsWith('/')) router.navigate(redirect as never);
      }}
    />
  );
}

/** The phone → OTP form; also shown by the 1-minute login gate (components/LoginGate). */
export function LoginForm({ onDone, title }: { onDone: () => void; title?: string }) {
  const { login, notify } = useStore();
  const t = useT();
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showCode, setShowCode] = useState(false);
  const [partnerCode, setPartnerCode] = useState('');

  async function send() {
    setError(null);
    if (!/^[0-9]{10}$/.test(phone)) return setError('Enter a valid 10 digit mobile number');
    setBusy(true);
    try {
      await api.sendLoginOtp(phone);
      setStep('otp');
      requestPushPermission(); // old app asked on the OTP screen; the FCM token becomes device_token
      notify('success', 'OTP sent');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not send OTP');
    } finally {
      setBusy(false);
    }
  }

  async function verify() {
    setError(null);
    if (!/^[0-9]{6}$/.test(otp)) return setError('Enter the 6 digit OTP');
    setBusy(true);
    try {
      const vid = await authStorage.visitorId();
      // typed partner code → recorded as a visit (a partner link opened earlier still wins: first-touch)
      const typed = partnerCode.trim().toUpperCase();
      if (typed) {
        try {
          await api.recordRefVisit(typed, vid, 'manual');
        } catch {
          setBusy(false);
          return setError('This partner code is not valid. Check it or leave it empty.');
        }
      }
      const user = await api.verifyLoginOtp(phone, otp, await authStorage.deviceToken(), (await authStorage.getRef()) ?? (typed || null), vid);
      authStorage.clearRef();
      const profile = await api.getProfile(user.user_id).catch(() => null);
      await login({ ...user, ...(profile ?? {}), user_id: user.user_id });
      subscribeAllUsers(); // same as the old app: logged-in users get the admin's broadcast notifications
      notify('success', 'Welcome to Right Human');
      onDone();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Login failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.white }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
        <View style={styles.badge}><Ionicons name="person" size={30} color={colors.white} /></View>
        <H1 style={{ marginTop: space.lg }}>{step === 'phone' ? title ?? 'Login or sign up' : 'Verify your number'}</H1>
        <Small style={{ color: colors.muted, marginTop: 6 }}>
          {step === 'phone' ? 'We will send a 6 digit OTP to your mobile number. New numbers get an account automatically.' : `Enter the OTP sent to +91 ${phone}`}
        </Small>

        {step === 'phone' ? (
          <View style={styles.phoneRow}>
            <Text style={styles.prefix}>+91</Text>
            <TextInput
              value={phone}
              onChangeText={(v) => setPhone(v.replace(/\D/g, ''))}
              keyboardType="number-pad"
              maxLength={10}
              autoFocus
              autoComplete="tel"
              placeholder="Mobile number"
              placeholderTextColor={colors.muted}
              accessibilityLabel="Mobile number"
              style={styles.phoneInput}
              onSubmitEditing={send}
            />
          </View>
        ) : (
          <TextInput
            value={otp}
            onChangeText={(v) => setOtp(v.replace(/\D/g, ''))}
            keyboardType="number-pad"
            maxLength={6}
            autoFocus
            textContentType="oneTimeCode"
            autoComplete="sms-otp"
            placeholder="• • • • • •"
            placeholderTextColor={colors.muted}
            accessibilityLabel="OTP"
            style={styles.otp}
            onSubmitEditing={verify}
          />
        )}

        {step === 'otp' ? (
          showCode ? (
            <TextInput
              value={partnerCode}
              onChangeText={(v) => setPartnerCode(v.replace(/[^A-Za-z0-9]/g, '').toUpperCase())}
              autoCapitalize="characters"
              maxLength={32}
              placeholder="Partner code (optional)"
              placeholderTextColor={colors.muted}
              accessibilityLabel="Partner code (optional)"
              style={styles.code}
            />
          ) : (
            <Pressable onPress={() => setShowCode(true)} hitSlop={8} style={{ marginTop: space.md }}>
              <Text style={styles.link}>{t('Have a partner code?')}</Text>
            </Pressable>
          )
        ) : null}
        {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}
        <Button title={step === 'phone' ? 'Send OTP' : 'Verify & continue'} size="lg" loading={busy} onPress={step === 'phone' ? send : verify} style={{ marginTop: space.xl }} />
        {step === 'otp' ? (
          <View style={styles.links}>
            <Pressable onPress={() => { setStep('phone'); setOtp(''); setError(null); }} hitSlop={8}><Text style={styles.link}>Change number</Text></Pressable>
            <Pressable onPress={send} disabled={busy} hitSlop={8}><Text style={styles.link}>Resend OTP</Text></Pressable>
          </View>
        ) : null}
        <Small style={{ color: colors.muted, marginTop: space.xxl, textAlign: 'center' }}>By continuing you agree to our Terms & Conditions and Privacy Policy.</Small>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: space.xl, paddingTop: space.xxl },
  badge: { width: 60, height: 60, borderRadius: 30, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  phoneRow: { flexDirection: 'row', alignItems: 'center', marginTop: space.xl, borderWidth: 1.5, borderColor: colors.primary, borderRadius: radius.md, height: 54, paddingHorizontal: 14 },
  prefix: { fontSize: 17, fontWeight: '700', color: colors.ink, marginRight: 10 },
  phoneInput: { flex: 1, fontSize: 18, color: colors.ink, letterSpacing: 1 },
  otp: { marginTop: space.xl, height: 58, borderWidth: 1.5, borderColor: colors.primary, borderRadius: radius.md, fontSize: 26, letterSpacing: 12, textAlign: 'center', color: colors.ink, fontWeight: '700' },
  error: { color: colors.danger, marginTop: space.md, fontSize: 13 },
  code: { marginTop: space.md, height: 48, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, paddingHorizontal: 14, fontSize: 16, color: colors.ink, letterSpacing: 1 },
  links: { flexDirection: 'row', justifyContent: 'space-between', marginTop: space.lg },
  link: { color: colors.primary, fontWeight: '700' },
});
