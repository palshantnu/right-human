/** OTP login: loginpostotp { phone } → verifyotppost { mobilenumber, otp, device_token } (same as the old app). */
import { Ionicons } from '@react-native-vector-icons/ionicons/static';
import { router, useParams } from '../navigation/router';
import { useEffect, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Button } from '../components/ui';
import * as api from '../lib/api';
import { authStorage } from '../lib/auth-storage';
import { requestPushPermission, subscribeAllUsers } from '../lib/push';
import { useT } from '../lib/i18n';
import { useStore } from '../store/StoreProvider';
import { colors, radius, space } from '../theme';
import { useKeyboardPadding } from '../hooks/useKeyboardPadding';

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
  const kb = useKeyboardPadding();
  const { login, notify } = useStore();
  const t = useT();
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showCode, setShowCode] = useState(false);
  const [partnerCode, setPartnerCode] = useState('');
  const [wait, setWait] = useState(0);
  const otpRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  // "Resend OTP" unlocks after 30 seconds
  useEffect(() => {
    if (wait <= 0) return;
    const id = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);

  async function send() {
    setError(null);
    if (!/^[0-9]{10}$/.test(phone)) return setError('Enter a valid 10 digit mobile number');
    setBusy(true);
    try {
      await api.sendLoginOtp(phone);
      setStep('otp');
      setWait(30);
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

  const phoneOk = /^[0-9]{10}$/.test(phone);
  return (
    <View ref={kb.ref} style={{ flex: 1, backgroundColor: colors.surface, paddingBottom: kb.padding }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled" bounces={false}>
        <View style={styles.hero}>
          <View style={[styles.blob, { top: -60, right: -40, width: 180, height: 180 }]} />
          <View style={[styles.blob, { bottom: -50, left: -30, width: 130, height: 130 }]} />
          <Image source={require('../../assets/logo.png')} style={styles.logo} accessibilityIgnoresInvertColors />
          <Text style={styles.brand}>Right Human</Text>
          <Text style={styles.tagline}>{t('Start your own business with small investment')}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.title} accessibilityRole="header">
            {t(step === 'phone' ? title ?? 'Login or sign up' : 'Verify your number')}
          </Text>
          <Text style={styles.sub}>
            {step === 'phone' ? t('We will send a 6 digit OTP to your mobile number. New numbers get an account automatically.') : `${t('Enter the OTP sent to')} +91 ${phone}`}
          </Text>

          {step === 'phone' ? (
            <View style={[styles.phoneRow, phoneOk && { borderColor: colors.primary }]}>
              <View style={styles.cc}>
                <Text style={styles.flag}>🇮🇳</Text>
                <Text style={styles.prefix}>+91</Text>
              </View>
              <TextInput
                value={phone}
                onChangeText={(v) => setPhone(v.replace(/\D/g, ''))}
                keyboardType="number-pad"
                maxLength={10}
                autoFocus
                autoComplete="tel"
                placeholder={t('Mobile number')}
                placeholderTextColor={colors.muted}
                accessibilityLabel="Mobile number"
                style={styles.phoneInput}
                onSubmitEditing={send}
              />
              {phoneOk ? <Ionicons name="checkmark-circle" size={22} color={colors.success} /> : null}
            </View>
          ) : (
            <Pressable onPress={() => otpRef.current?.focus()} accessibilityLabel="OTP" style={styles.otpRow}>
              {Array.from({ length: 6 }, (_, i) => (
                <View key={i} style={[styles.otpBox, i === Math.min(otp.length, 5) && styles.otpBoxOn, otp[i] ? styles.otpBoxFilled : null]}>
                  <Text style={styles.otpDigit}>{otp[i] ?? ''}</Text>
                </View>
              ))}
              <TextInput
                ref={otpRef}
                value={otp}
                onChangeText={(v) => setOtp(v.replace(/\D/g, '').slice(0, 6))}
                keyboardType="number-pad"
                maxLength={6}
                autoFocus
                textContentType="oneTimeCode"
                autoComplete="sms-otp"
                caretHidden
                style={styles.otpHidden}
                onSubmitEditing={verify}
              />
            </Pressable>
          )}

          {step === 'otp' ? (
            showCode ? (
              <TextInput
                value={partnerCode}
                onChangeText={(v) => setPartnerCode(v.replace(/[^A-Za-z0-9]/g, '').toUpperCase())}
                autoCapitalize="characters"
                maxLength={32}
                placeholder={t('Partner code (optional)')}
                placeholderTextColor={colors.muted}
                accessibilityLabel="Partner code (optional)"
                style={styles.code}
              />
            ) : (
              <Pressable onPress={() => setShowCode(true)} hitSlop={8} style={styles.codeLink}>
                <Ionicons name="pricetag-outline" size={15} color={colors.primary} />
                <Text style={styles.link}>{t('Have a partner code?')}</Text>
              </Pressable>
            )
          ) : null}

          {error ? (
            <View style={styles.errorBox} accessibilityRole="alert">
              <Ionicons name="alert-circle" size={16} color={colors.danger} />
              <Text style={styles.error}>{t(error)}</Text>
            </View>
          ) : null}

          <Button
            title={step === 'phone' ? 'Send OTP' : 'Verify & continue'}
            icon={step === 'phone' ? 'chatbubble-ellipses-outline' : 'shield-checkmark-outline'}
            size="lg"
            loading={busy}
            disabled={step === 'phone' ? !phoneOk : otp.length !== 6}
            onPress={step === 'phone' ? send : verify}
            style={{ marginTop: space.xl }}
            full
          />

          {step === 'otp' ? (
            <View style={styles.links}>
              <Pressable onPress={() => { setStep('phone'); setOtp(''); setError(null); }} hitSlop={8} style={styles.inline}>
                <Ionicons name="create-outline" size={15} color={colors.primary} />
                <Text style={styles.link}>{t('Change number')}</Text>
              </Pressable>
              {wait > 0 ? (
                <Text style={styles.muted}>{t('Resend OTP')} 0:{String(wait).padStart(2, '0')}</Text>
              ) : (
                <Pressable onPress={send} disabled={busy} hitSlop={8}>
                  <Text style={styles.link}>{t('Resend OTP')}</Text>
                </Pressable>
              )}
            </View>
          ) : null}
        </View>

        <View style={styles.perks}>
          {[
            { icon: 'shield-checkmark-outline' as const, label: 'Secure OTP login' },
            { icon: 'cube-outline' as const, label: 'Track your orders' },
            { icon: 'headset-outline' as const, label: 'Training & support' },
          ].map((p) => (
            <View key={p.label} style={styles.perk}>
              <View style={styles.perkIcon}>
                <Ionicons name={p.icon} size={18} color={colors.primary} />
              </View>
              <Text style={styles.perkText}>{t(p.label)}</Text>
            </View>
          ))}
        </View>
        <Text style={styles.terms}>{t('By continuing you agree to our Terms & Conditions and Privacy Policy.')}</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: colors.primary, paddingTop: space.xxl, paddingBottom: 64, alignItems: 'center', overflow: 'hidden' },
  blob: { position: 'absolute', borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.08)' },
  logo: { width: 64, height: 64, borderRadius: 18, borderWidth: 3, borderColor: 'rgba(255,255,255,0.35)' },
  brand: { color: colors.white, fontSize: 24, fontWeight: '800', marginTop: space.md, letterSpacing: 0.3 },
  tagline: { color: 'rgba(255,255,255,0.88)', fontSize: 13, marginTop: 4, textAlign: 'center', paddingHorizontal: space.xl },
  card: {
    marginHorizontal: space.lg,
    marginTop: -40,
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: space.xl,
    shadowColor: '#1d1714',
    shadowOpacity: 0.12,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  title: { fontSize: 22, fontWeight: '800', color: colors.ink },
  sub: { fontSize: 13, lineHeight: 19, color: colors.muted, marginTop: 6 },
  phoneRow: { flexDirection: 'row', alignItems: 'center', marginTop: space.xl, borderWidth: 1.5, borderColor: colors.line, borderRadius: radius.md, height: 56, paddingRight: 14, backgroundColor: colors.surface },
  cc: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, height: '100%', borderRightWidth: 1, borderRightColor: colors.line, marginRight: 12 },
  flag: { fontSize: 18 },
  prefix: { fontSize: 16, fontWeight: '700', color: colors.ink },
  phoneInput: { flex: 1, fontSize: 18, color: colors.ink, letterSpacing: 1.5, fontWeight: '600' },
  otpRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: space.xl },
  otpBox: { width: 46, height: 56, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  otpBoxOn: { borderColor: colors.primary, backgroundColor: colors.white },
  otpBoxFilled: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  otpDigit: { fontSize: 22, fontWeight: '800', color: colors.ink },
  otpHidden: { position: 'absolute', width: 1, height: 1, opacity: 0 },
  code: { marginTop: space.lg, height: 48, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, paddingHorizontal: 14, fontSize: 16, color: colors.ink, letterSpacing: 1 },
  codeLink: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: space.lg },
  errorBox: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: space.md, backgroundColor: colors.dangerSoft, borderRadius: radius.sm, padding: 10 },
  error: { color: colors.danger, fontSize: 13, flex: 1 },
  links: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: space.lg },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  link: { color: colors.primary, fontWeight: '700' },
  muted: { color: colors.muted, fontWeight: '600' },
  perks: { flexDirection: 'row', justifyContent: 'space-around', marginTop: space.xl, paddingHorizontal: space.lg },
  perk: { alignItems: 'center', gap: 6, flex: 1 },
  perkIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  perkText: { fontSize: 11, color: colors.text, textAlign: 'center', fontWeight: '600' },
  terms: { fontSize: 11, color: colors.muted, textAlign: 'center', marginTop: space.xl, marginBottom: space.xl, paddingHorizontal: space.xl },
});
