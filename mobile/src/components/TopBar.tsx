import { useT } from '../lib/i18n';
import { Ionicons } from '@react-native-vector-icons/ionicons/static';
import { router } from '../navigation/router';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../store/StoreProvider';
import { colors, radius, space } from '../theme';
import { IconButton } from './ui';

/** Tab screens' header: logo, wishlist + cart, and a search field that opens the search screen */
export function TopBar({ title, search = true }: { title?: string; search?: boolean }) {
  const t = useT();
  const insets = useSafeAreaInsets();
  const { cart, wishlist } = useStore();
  return (
    <View style={[styles.wrap, { paddingTop: insets.top + 6 }]}>
      <View style={styles.row}>
        {title ? (
          <Text style={styles.title} accessibilityRole="header">{t(title)}</Text>
        ) : (
          <View style={styles.brand}>
            <Image source={require('../../assets/logo.png')} style={styles.logo} resizeMode="contain" accessibilityIgnoresInvertColors />
            <Text style={styles.brandText}>Right Human</Text>
          </View>
        )}
        <View style={styles.actions}>
          <IconButton icon="heart-outline" label="Wishlist" badge={wishlist.length} onPress={() => router.push('/wishlist')} />
          <IconButton icon="bag-handle-outline" label="Cart" badge={cart.count} onPress={() => router.push('/cart')} />
        </View>
      </View>
      {search ? (
        <Pressable onPress={() => router.push('/search')} accessibilityRole="search" accessibilityLabel="Search products" style={styles.search}>
          <Ionicons name="search" size={18} color={colors.muted} />
          <Text style={styles.searchText}>Search machines, kits, guides…</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { backgroundColor: colors.white, paddingHorizontal: space.lg, paddingBottom: space.md, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logo: { width: 34, height: 34 },
  brandText: { fontSize: 19, fontWeight: '800', color: colors.primary, letterSpacing: -0.3 },
  title: { fontSize: 22, fontWeight: '800', color: colors.ink },
  actions: { flexDirection: 'row', gap: 4 },
  search: { marginTop: space.md, height: 44, borderRadius: radius.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12 },
  searchText: { color: colors.muted, fontSize: 14 },
});
