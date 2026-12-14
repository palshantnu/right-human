import { Ionicons } from '@react-native-vector-icons/ionicons/static';
import { router } from '../navigation/router';
import { useEffect, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LANGUAGES, useI18n } from '../lib/i18n';
import { TopBar } from '../components/TopBar';
import { Button, H2, Small, type IconName } from '../components/ui';
import { useWhatsApp } from '../hooks/useWhatsApp';
import { useStore } from '../store/StoreProvider';
import { config } from '../lib/config';
import * as api from '../lib/api';
import { colors, radius, space } from '../theme';
import { WhatsAppFab } from '../components/WhatsAppFab';

type Item = { icon: IconName; label: string; href?: string; onPress?: () => void; auth?: boolean };

const TILES: Item[] = [
  { icon: 'cube-outline', label: 'Orders', href: '/orders', auth: true },
  { icon: 'heart-outline', label: 'Wishlist', href: '/wishlist', auth: true },
  { icon: 'cart-outline', label: 'Cart', href: '/cart', auth: true },
  { icon: 'headset-outline', label: 'Help', href: '/consult' },
];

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
      <TopBar title="My account" search={false} />
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={styles.hero}>
          {user ? (
            <Pressable onPress={() => router.push('/profile')} style={styles.profile} accessibilityRole="button" accessibilityLabel="Edit profile">
              <View style={styles.avatar}><Text style={styles.avatarText}>{(user.name || 'R').slice(0, 1).toUpperCase()}</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={styles.heroName} numberOfLines={1}>{user.name || t('Welcome!')}</Text>
                <Small style={{ color: colors.muted }}>+91 {user.phone}</Small>
                {!user.name ? <Small style={{ color: colors.primary, fontWeight: '700', marginTop: 2 }}>Complete your profile</Small> : null}
              </View>
              <View style={styles.edit}><Ionicons name="create-outline" size={16} color={colors.primary} /><Text style={styles.editText}>{t('Edit')}</Text></View>
            </Pressable>
          ) : (
            <View style={{ gap: space.md }}>
              <Text style={styles.heroName}>{t('Welcome to Right Human')}</Text>
              <Small style={{ color: colors.muted }}>Login with your mobile number to track orders and save products.</Small>
              <Button title="Login / Sign up" onPress={() => router.push('/login')} />
            </View>
          )}
          <View style={styles.tiles}>
            {TILES.map((it) => (
              <Pressable key={it.label} onPress={() => go(it)} style={styles.tile} accessibilityRole="button">
                <Ionicons name={it.icon} size={20} color={colors.primary} />
                <Text style={styles.tileText}>{t(it.label)}</Text>
                {it.label === 'Cart' && cart.count ? <View style={styles.tileBadge}><Text style={styles.tileBadgeText}>{cart.count}</Text></View> : null}
                {it.label === 'Wishlist' && wishlist.length ? <View style={styles.tileBadge}><Text style={styles.tileBadgeText}>{wishlist.length}</Text></View> : null}
              </Pressable>
            ))}
          </View>
        </View>

        {partner ? (
          <Pressable onPress={() => router.push('/refer')} style={styles.refer} accessibilityRole="button">
            <View style={styles.referIcon}><Ionicons name="gift" size={22} color={colors.white} /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.referTitle}>{t('Refer & Earn')}</Text>
              <Small style={{ color: colors.text }}>Share your code and earn on every order</Small>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.primary} />
          </Pressable>
        ) : null}

        {groups.map((g) => (
          <View key={g.title} style={styles.groupBlock}>
            <Text style={styles.groupTitle}>{t(g.title)}</Text>
            <View>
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
          <View style={{ paddingHorizontal: space.lg, marginTop: space.lg }}>
            <Button
              title="Logout"
              variant="outline"
              icon="log-out-outline"
              onPress={() => Alert.alert('Logout?', undefined, [{ text: 'Cancel', style: 'cancel' }, { text: 'Logout', style: 'destructive', onPress: () => logout() }])}
            />
          </View>
        ) : null}
        <Small style={{ textAlign: 'center', color: colors.muted, marginTop: space.lg }}>Right Human v{config.appVersion}</Small>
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
      <WhatsAppFab />
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: colors.white, padding: space.lg, gap: space.lg },
  profile: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  avatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.white, fontSize: 22, fontWeight: '800' },
  heroName: { fontSize: 19, fontWeight: '800', color: colors.ink },
  edit: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderColor: colors.primaryLine, backgroundColor: colors.primarySoft, borderRadius: radius.sm, paddingHorizontal: 10, paddingVertical: 6 },
  editText: { color: colors.primary, fontWeight: '700', fontSize: 12 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  tile: { width: '48.6%', flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: colors.line, borderRadius: radius.sm, paddingHorizontal: space.md, height: 50 },
  tileText: { flex: 1, fontSize: 14, fontWeight: '700', color: colors.ink },
  tileBadge: { minWidth: 20, height: 20, borderRadius: 10, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },
  tileBadgeText: { color: colors.white, fontSize: 11, fontWeight: '800' },
  refer: { flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: colors.primarySoft, marginTop: space.sm, padding: space.lg, borderTopWidth: 1, borderBottomWidth: 1, borderColor: colors.primaryLine },
  referIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  referTitle: { fontSize: 16, fontWeight: '800', color: colors.primaryDark },
  groupBlock: { backgroundColor: colors.white, marginTop: space.sm, paddingTop: space.lg },
  groupTitle: { fontSize: 16, fontWeight: '800', color: colors.ink, paddingHorizontal: space.lg, marginBottom: space.xs },
  item: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingVertical: 14 },
  itemBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  itemText: { flex: 1, fontSize: 15, color: colors.ink, fontWeight: '500' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.white, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: space.lg, gap: 2, paddingBottom: space.xxl },
  langRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 12, paddingHorizontal: space.md, borderRadius: radius.md },
});
