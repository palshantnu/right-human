/** Shop: section categories (chips) → their businesses (sub-categories) → products */
import { Ionicons } from '@react-native-vector-icons/ionicons/static';
import { router } from '../navigation/router';
import { useEffect, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppImage } from '../components/AppImage';
import { TopBar } from '../components/TopBar';
import { Chip, Empty, ErrorState, Loading } from '../components/ui';
import { useAsync } from '../hooks/useAsync';
import * as api from '../lib/api';
import { categoryImage } from '../lib/assets';
import { useStore } from '../store/StoreProvider';
import { colors, radius, space } from '../theme';
import { HOME_SECTION_CATEGORY } from '../data/content';

const QUICK_LISTS: { kind: api.ListKind; label: string; icon: 'flash' | 'trophy' | 'sparkles' | 'star' }[] = [
  { kind: 'today', label: "Today's deals", icon: 'flash' },
  { kind: 'best', label: 'Best sellers', icon: 'trophy' },
  { kind: 'new', label: 'New arrivals', icon: 'sparkles' },
  { kind: 'featured', label: 'Featured', icon: 'star' },
];

export default function Categories() {
  const { userId } = useStore();
  const home = useAsync(() => api.getHome(userId), [userId]);
  const names = (home.data?.productCategories ?? []).map((c) => c.name).filter(Boolean);
  const [active, setActive] = useState<string>(HOME_SECTION_CATEGORY);
  useEffect(() => {
    if (names.length && !names.includes(active)) setActive(names.includes(HOME_SECTION_CATEGORY) ? HOME_SECTION_CATEGORY : names[0]);
  }, [names.join('|')]); // eslint-disable-line react-hooks/exhaustive-deps
  const sections = useAsync(() => api.getSections(active), [active]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <TopBar title="Shop" />
      <FlatList
        data={sections.data ?? []}
        numColumns={3}
        keyExtractor={(s) => `${s.id}`}
        columnWrapperStyle={{ gap: space.md }}
        contentContainerStyle={{ padding: space.lg, gap: space.md, paddingBottom: 40, flexGrow: 1 }}
        ListHeaderComponent={
          <View style={{ gap: space.lg }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
              {QUICK_LISTS.map((l) => (
                <Pressable key={l.kind} style={styles.quick} onPress={() => router.push({ pathname: '/list/[kind]', params: { kind: l.kind } })} accessibilityRole="button">
                  <Ionicons name={l.icon} size={18} color={colors.primary} />
                  <Text style={styles.quickText}>{l.label}</Text>
                </Pressable>
              ))}
            </ScrollView>
            {names.length > 1 ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
                {names.map((n) => <Chip key={n} label={n} active={n === active} onPress={() => setActive(n)} />)}
              </ScrollView>
            ) : null}
            <Text style={styles.heading}>{active}</Text>
          </View>
        }
        ListEmptyComponent={
          sections.loading ? <Loading /> : sections.error ? <ErrorState message={sections.error} onRetry={sections.reload} /> : <Empty title="Nothing here yet" text="Try another category." />
        }
        renderItem={({ item }) => (
          <Pressable
            style={styles.tile}
            accessibilityRole="button"
            accessibilityLabel={item.name}
            onPress={() => router.push({ pathname: '/section/[slug]', params: { slug: item.slug, title: item.name } })}
          >
            <AppImage uri={categoryImage(item.image)} style={styles.tileImage} />
            <Text style={styles.tileText} numberOfLines={2}>{item.name}</Text>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  quick: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.white, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 10, borderWidth: 1, borderColor: colors.line },
  quickText: { fontWeight: '700', color: colors.ink, fontSize: 13 },
  heading: { fontSize: 18, fontWeight: '800', color: colors.ink },
  tile: { flex: 1, maxWidth: '31.5%', backgroundColor: colors.white, borderRadius: radius.lg, padding: space.sm, alignItems: 'center', borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  tileImage: { width: '100%', aspectRatio: 1, borderRadius: radius.md },
  tileText: { marginTop: 6, fontSize: 12, fontWeight: '600', color: colors.ink, textAlign: 'center', minHeight: 32 },
});
