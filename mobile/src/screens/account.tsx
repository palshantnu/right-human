import { Ionicons } from '@react-native-vector-icons/ionicons/static';
import { router } from '../navigation/router';
import { useEffect, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LANGUAGES, useI18n } from '../lib/i18n';
import { TopBar } from '../components/TopBar';
import { Button, Card, H2, Small, type IconName } from '../components/ui';
import { useWhatsApp } from '../hooks/useWhatsApp';
import { useStore } from '../store/StoreProvider';
import { config } from '../lib/config';
import * as api from '../lib/api';
import { colors, radius, space } from '../theme';

type Item = { icon: IconName; label: string; href?: string; onPress?: () => void; auth?: boolean };

export default function Account() {
  const { user, logout, cart, wishlist } = useStore();
  const wa = useWhatsApp();
  const { lang, setLang, t } = useI18n();
  const [picker, setPicker] = useState(false);
  // Refer & Earn shows only for approved partners (the API returns null for everyone else).
  const [partner, setPartner] = useState(false);
  useEffect(() => {
    if (!user) return setPartner(false);
    let live = true;
    api.getMyReferral(user.user_id).then((d) => live && setPartner(Boolean(d))).catch(() => undefined);
    return () => {
      live = false;
    };
  }, [user]);

  const groups: { title: string; items: Item[] }[] = [
    ...(partner ? [{ title: 'Partner', items: [{ icon: 'gift-outline' as IconName, label: 'Refer & Earn', href: '/refer', auth: true }] }] : []),
    {
      title: 'Settings',
      items: [{ icon: 'language-outline', label: `Language: ${LANGUAGES.find((l) => l.code === lang)?.native ?? 'English'}`, onPress: () => setPicker(true) }],
    },
    {
      title: 'Shopping',
      items: [
        { icon: 'receipt-outline', label: 'My orders', href: '/orders', auth: true },
        { icon: 'bag-handle-outline', label: `My cart${cart.count ? ` (${cart.count})` : ''}`, href: '/cart', auth: true },
        { icon: 'heart-outline', label: `Wishlist${wishlist.length ? ` (${wishlist.length})` : ''}`, href: '/wishlist', auth: true },
        { icon: 'location-outline', label: 'Delivery address', href: '/address', auth: true },
      ],
    },
    {
      title: 'Products',
      items: [
        { icon: 'star-outline', label: 'New arrivals', href: '/list/new' },
        { icon: 'flame-outline', label: 'Featured products', href: '/list/featured' },
        { icon: 'ribbon-outline', label: 'Best products', href: '/list/best' },
        { icon: 'pricetag-outline', label: "Today's deals", href: '/list/today' },
      ],
    },
    {
      title: 'Help',
      items: [
        { icon: 'sparkles-outline', label: 'Ask Right Human AI', href: '/ai' },
        { icon: 'headset-outline', label: 'Customer service', href: '/consult' },
        { icon: 'ticket-outline', label: 'Raise a support ticket', href: '/support', auth: true },
        { icon: 'logo-whatsapp', label: 'Chat on WhatsApp', onPress: () => wa.open() },
        { icon: 'help-circle-outline', label: 'FAQs', href: '/faqs' },
        { icon: 'call-outline', label: 'Contact us', href: '/contact' },
      ],
    },
    {
      title: 'About',
      items: [
        { icon: 'information-circle-outline', label: 'About Right Human', href: '/page/about' },
        { icon: 'document-text-outline', label: 'Terms & conditions', href: '/page/terms' },
        { icon: 'shield-checkmark-outline', label: 'Privacy policy', href: '/page/privacy' },
        { icon: 'return-down-back-outline', label: 'Return policy', href: '/page/returns' },
      ],
    },
  ];

  const go = (it: Item) => {
    if (it.onPress) return it.onPress();
    if (it.auth && !user) return router.push({ pathname: '/login', params: { redirect: it.href } });
    if (it.href) router.push(it.href as never);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <TopBar title="Account" search={false} />
      <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.lg, paddingBottom: 40 }}>
        {user ? (
          <Card onPress={() => router.push('/profile')} style={styles.profile}>
            <View style={styles.avatar}><Text style={styles.avatarText}>{(user.name || 'R').slice(0, 1).toUpperCase()}</Text></View>
            <View style={{ flex: 1 }}>
              <H2>{user.name || 'Welcome!'}</H2>
              <Small style={{ color: colors.muted }}>+91 {user.phone}</Small>
              {!user.name ? <Small style={{ color: colors.primary, fontWeight: '700', marginTop: 2 }}>Complete your profile</Small> : null}
            </View>
            <Ionicons name="create-outline" size={20} color={colors.primary} />
          </Card>
        ) : (
          <Card style={{ gap: space.md }}>
            <H2>Welcome to Right Human</H2>
            <Small style={{ color: colors.muted }}>Login with your mobile number to track orders and save products.</Small>
            <Button title="Login / Sign up" onPress={() => router.push('/login')} />
          </Card>
        )}

        {groups.map((g) => (
          <View key={g.title}>
            <Text style={styles.groupTitle}>{t(g.title)}</Text>
            <View style={styles.group}>
              {g.items.map((it, i) => (
                <Pressable key={it.label} onPress={() => go(it)} accessibilityRole="button" style={({ pressed }) => [styles.item, i > 0 && styles.itemBorder, pressed && { backgroundColor: colors.surface }]}>
                  <Ionicons name={it.icon} size={20} color={colors.primary} />
                  <Text style={styles.itemText}>{it.label.startsWith('Language:') ? `${t('Language')}: ${it.label.slice(10)}` : t(it.label)}</Text>
                  <Ionicons name="chevron-forward" size={18} color={colors.muted} />
                </Pressable>
              ))}
            </View>
          </View>
        ))}

        {user ? (
          <Button
            title="Logout"
            variant="outline"
            icon="log-out-outline"
            onPress={() => Alert.alert('Logout?', undefined, [{ text: 'Cancel', style: 'cancel' }, { text: 'Logout', style: 'destructive', onPress: () => logout() }])}
          />
        ) : null}
        <Small style={{ textAlign: 'center', color: colors.muted }}>Right Human v{config.appVersion}</Small>
      </ScrollView>

      <Modal visible={picker} transparent animationType="fade" onRequestClose={() => setPicker(false)}>
        <Pressable style={styles.backdrop} onPress={() => setPicker(false)} accessibilityLabel="Close">
          <Pressable style={styles.sheet} onPress={() => undefined}>
            <H2>{t('Language')}</H2>
            {LANGUAGES.map((l) => (
              <Pressable
                key={l.code}
                accessibilityRole="radio"
                accessibilityState={{ checked: lang === l.code }}
                onPress={() => {
                  setLang(l.code);
                  setPicker(false);
                }}
                style={[styles.langRow, lang === l.code && { backgroundColor: colors.primarySoft }]}
              >
                <Text style={styles.itemText}>{l.native}</Text>
                <Small style={{ color: colors.muted }}>{l.name}</Small>
                {lang === l.code ? <Ionicons name="checkmark" size={20} color={colors.primary} /> : null}
              </Pressable>
            ))}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  profile: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  avatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.white, fontSize: 22, fontWeight: '800' },
  groupTitle: { fontSize: 12, fontWeight: '800', color: colors.muted, letterSpacing: 0.6, textTransform: 'uppercase', marginBottom: space.sm, marginLeft: 4 },
  group: { backgroundColor: colors.white, borderRadius: radius.lg, overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  item: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingVertical: 14 },
  itemBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  itemText: { flex: 1, fontSize: 15, color: colors.ink, fontWeight: '500' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.white, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: space.lg, gap: 2, paddingBottom: space.xxl },
  langRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 12, paddingHorizontal: space.md, borderRadius: radius.md },
});
