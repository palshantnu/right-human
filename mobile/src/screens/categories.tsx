/**
 * Categories (marketplace layout): section categories in a left rail, their businesses
 * (sub-categories) as a grid on the right, with quick lists on top of the grid.
 */
import { Ionicons } from '@react-native-vector-icons/ionicons/static';
import { router } from '../navigation/router';
import { useEffect, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppImage } from '../components/AppImage';
import { TopBar } from '../components/TopBar';
import { Empty, ErrorState, Loading, type IconName } from '../components/ui';
import { useAsync } from '../hooks/useAsync';
import * as api from '../lib/api';
import { categoryImage } from '../lib/assets';
import { useT } from '../lib/i18n';
import { useStore } from '../store/StoreProvider';
import { colors, radius, space } from '../theme';
import { HOME_SECTION_CATEGORY } from '../data/content';
import { WhatsAppFab } from '../components/WhatsAppFab';

const QUICK_LISTS: { kind: api.ListKind; label: string; icon: IconName; tint: string }[] = [
  { kind: 'today', label: "Today's deals", icon: 'flash', tint: '#c2410c' },
  { kind: 'best', label: 'Best sellers', icon: 'trophy', tint: '#a16207' },
  { kind: 'new', label: 'New arrivals', icon: 'sparkles', tint: '#7c3aed' },
  { kind: 'featured', label: 'Featured', icon: 'star', tint: '#db2777' },
];

export default function Categories() {
  const { userId } = useStore();
  const t = useT();
  const home = useAsync(() => api.getHome(userId), [userId]);
  const cats = (home.data?.productCategories ?? []).filter((c) => c.name);
  const names = cats.map((c) => c.name);
  const [active, setActive] = useState<string>(HOME_SECTION_CATEGORY);
  useEffect(() => {
    if (names.length && !names.includes(active)) setActive(names.includes(HOME_SECTION_CATEGORY) ? HOME_SECTION_CATEGORY : names[0]);
  }, [names.join('|')]); // eslint-disable-line react-hooks/exhaustive-deps
  const sections = useAsync(() => api.getSections(active), [active]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.white }}>
      <TopBar title="All categories" />
      <View style={{ flex: 1, flexDirection: 'row' }}>
        {/* left rail */}
        {cats.length > 1 ? (
          <ScrollView style={styles.rail} contentContainerStyle={{ paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
            {cats.map((c) => {
              const on = c.name === active;
              return (
                <Pressable key={c.id} onPress={() => setActive(c.name)} style={[styles.railItem, on && styles.railItemOn]} accessibilityRole="tab" accessibilityState={{ selected: on }}>
                  {on ? <View style={styles.railBar} /> : null}
                  <View style={[styles.railImage, on && { borderColor: colors.primary }]}>
                    <AppImage uri={categoryImage(c.image)} style={{ width: 40, height: 40 }} />
                  </View>
                  <Text style={[styles.railText, on && { color: colors.primary, fontWeight: '800' }]} numberOfLines={2}>{t(c.name)}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}

        {/* right panel */}
        <FlatList
          style={{ flex: 1 }}
          data={sections.data ?? []}
          numColumns={2}
          keyExtractor={(s) => `${s.id}`}
          columnWrapperStyle={{ gap: space.sm }}
          contentContainerStyle={{ padding: space.md, gap: space.sm, paddingBottom: 40, flexGrow: 1 }}
          ListHeaderComponent={
            <View style={{ gap: space.md, marginBottom: space.xs }}>
              <View style={styles.hero}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.heroEyebrow}>{t('CATEGORY')}</Text>
                  <Text style={styles.heroTitle} numberOfLines={2}>{t(active)}</Text>
                  <Text style={styles.heroSub}>
                    {sections.data ? `${sections.data.length} ${t(sections.data.length === 1 ? 'business' : 'businesses')}` : ' '}
                  </Text>
                </View>
                <View style={styles.heroImage}>
                  <AppImage uri={categoryImage(cats.find((c) => c.name === active)?.image ?? null)} style={{ width: '100%', height: '100%' }} />
                </View>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
                {QUICK_LISTS.map((l) => (
                  <Pressable key={l.kind} style={styles.quick} onPress={() => router.push({ pathname: '/list/[kind]', params: { kind: l.kind } })} accessibilityRole="button">
                    <Ionicons name={l.icon} size={15} color={l.tint} />
                    <Text style={styles.quickText}>{t(l.label)}</Text>
                  </Pressable>
                ))}
              </ScrollView>
              <View style={styles.headingRow}>
                <Text style={styles.heading}>{t('Shop by business')}</Text>
                <View style={styles.headingLine} />
              </View>
            </View>
          }
          ListEmptyComponent={
            sections.loading || home.loading ? <Loading /> : sections.error ? <ErrorState message={sections.error} onRetry={sections.reload} /> : <Empty title="Nothing here yet" text="Try another category." />
          }
          renderItem={({ item }) => (
            <Pressable
              style={({ pressed }) => [styles.tile, pressed && { opacity: 0.85 }]}
              accessibilityRole="button"
              accessibilityLabel={item.name}
              onPress={() => router.push({ pathname: '/section/[slug]', params: { slug: item.slug, title: item.name } })}
            >
              <View style={styles.tileImage}>
                <AppImage uri={categoryImage(item.image)} style={{ width: '100%', height: '100%' }} />
              </View>
              <View style={styles.tileBody}>
                <Text style={styles.tileText} numberOfLines={2}>{t(item.name)}</Text>
                <View style={styles.tileGo}><Ionicons name="arrow-forward" size={12} color={colors.white} /></View>
              </View>
            </Pressable>
          )}
        />
      </View>
      <WhatsAppFab />
    </View>
  );
}

const styles = StyleSheet.create({
  rail: { width: 88, flexGrow: 0, backgroundColor: colors.surface },
  railItem: { alignItems: 'center', paddingVertical: space.md, paddingHorizontal: 6 },
  railItemOn: { backgroundColor: colors.white },
  railBar: { position: 'absolute', left: 0, top: 8, bottom: 8, width: 4, borderTopRightRadius: 4, borderBottomRightRadius: 4, backgroundColor: colors.primary },
  railImage: { width: 56, height: 56, borderRadius: 16, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderWidth: 1.5, borderColor: colors.line },
  railText: { marginTop: 6, fontSize: 11, lineHeight: 14, fontWeight: '600', color: colors.text, textAlign: 'center' },
  hero: { flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: colors.header, borderRadius: radius.lg, padding: space.md, overflow: 'hidden' },
  heroEyebrow: { color: 'rgba(255,255,255,0.75)', fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  heroTitle: { color: colors.white, fontSize: 18, lineHeight: 23, fontWeight: '800', marginTop: 2 },
  heroSub: { color: 'rgba(255,255,255,0.9)', fontSize: 12, fontWeight: '600', marginTop: 4 },
  heroImage: { width: 76, height: 76, borderRadius: 38, backgroundColor: colors.white, overflow: 'hidden', borderWidth: 3, borderColor: 'rgba(255,255,255,0.5)' },
  quick: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: colors.white, borderRadius: radius.pill, paddingHorizontal: 12, height: 34, borderWidth: 1, borderColor: colors.line },
  quickText: { fontWeight: '700', color: colors.ink, fontSize: 12 },
  headingRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  heading: { fontSize: 14, fontWeight: '800', color: colors.ink },
  headingLine: { flex: 1, height: 1, backgroundColor: colors.line },
  tile: { flex: 1, maxWidth: '49%', backgroundColor: colors.white, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' },
  tileImage: { width: '100%', aspectRatio: 1.15, backgroundColor: colors.well },
  tileBody: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 8, paddingVertical: 8 },
  tileText: { flex: 1, fontSize: 12, lineHeight: 16, fontWeight: '700', color: colors.ink, minHeight: 32 },
  tileGo: { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
});
