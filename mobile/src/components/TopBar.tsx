import { useT } from '../lib/i18n';
import { Ionicons } from '@react-native-vector-icons/ionicons/static';
import { router } from '../navigation/router';
import { useIsFocused } from '@react-navigation/native';
import { Image, Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../store/StoreProvider';
import { colors, radius, space } from '../theme';
import { IconButton } from './ui';

/**
 * Tab screens' header (marketplace style): brand-coloured bar with logo or title, wishlist + cart,
 * and a white search field that opens the search screen, with an "Ask AI" shortcut inside it.
 */
export function TopBar({ title, search = true }: { title?: string; search?: boolean }) {
  const t = useT();
  const insets = useSafeAreaInsets();
  const { cart, wishlist, user } = useStore();
  const focused = useIsFocused();
  return (
    <View style={[styles.wrap, { paddingTop: insets.top + 6 }]}>
      {/* white icons on the coloured bar; the app default (dark) comes back on other screens */}
      {focused ? <StatusBar barStyle="light-content" /> : null}
      <View style={styles.row}>
        {title ? (
          <Text style={styles.title} accessibilityRole="header">{t(title)}</Text>
        ) : (
          <View style={styles.brand}>
            <View style={styles.logoWrap}>
              <Image source={require('../../assets/logo.png')} style={styles.logo} resizeMode="contain" accessibilityIgnoresInvertColors />
            </View>
            <View>
              <Text style={styles.brandText}>Right Human</Text>
              <Text style={styles.hello} numberOfLines={1}>
                {user?.name ? `${t('Hi')}, ${user.name.split(' ')[0]}` : t('Start your own business')}
              </Text>
            </View>
          </View>
        )}
        <View style={styles.actions}>
          <IconButton icon="heart-outline" color={colors.white} label="Wishlist" badge={wishlist.length} onPress={() => router.push('/wishlist')} />
          <IconButton icon="cart-outline" color={colors.white} label="Cart" badge={cart.count} onPress={() => router.navigate('/cart')} />
        </View>
      </View>
      {search ? (
        <View style={styles.search}>
          <Pressable onPress={() => router.push('/search')} accessibilityRole="search" accessibilityLabel="Search products" style={styles.searchTap}>
            <Ionicons name="search" size={19} color={colors.muted} />
            <Text style={styles.searchText} numberOfLines={1}>{t('Search machines, kits, guides…')}</Text>
          </Pressable>
          <Pressable onPress={() => router.push('/ai')} accessibilityRole="button" accessibilityLabel="Ask Right Human AI" hitSlop={6} style={styles.ai}>
            <Ionicons name="sparkles" size={14} color={colors.primary} />
            <Text style={styles.aiText}>{t('Ask AI')}</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { backgroundColor: colors.header, paddingHorizontal: space.lg, paddingBottom: space.md },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  logoWrap: { width: 38, height: 38, borderRadius: 10, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  logo: { width: 30, height: 30 },
  brandText: { fontSize: 18, fontWeight: '800', color: colors.white, letterSpacing: -0.3 },
  hello: { fontSize: 12, color: 'rgba(255,255,255,0.85)', fontWeight: '500', maxWidth: 200 },
  title: { fontSize: 21, fontWeight: '800', color: colors.white, flex: 1 },
  actions: { flexDirection: 'row', gap: 2 },
  search: { marginTop: space.md, height: 46, borderRadius: radius.md, backgroundColor: colors.white, flexDirection: 'row', alignItems: 'center', paddingLeft: 12, paddingRight: 6 },
  searchTap: { flex: 1, height: '100%', flexDirection: 'row', alignItems: 'center', gap: 8 },
  searchText: { color: colors.muted, fontSize: 14, flex: 1 },
  ai: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 34, paddingHorizontal: 10, borderRadius: radius.sm, backgroundColor: colors.primarySoft, borderWidth: 1, borderColor: colors.primaryLine },
  aiText: { color: colors.primary, fontWeight: '800', fontSize: 12 },
});
