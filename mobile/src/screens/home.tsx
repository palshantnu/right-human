/** Home: banners, shop-by-business tiles, videos + customer service CTAs, product rails, trust and FAQs. */
import { Ionicons } from '@react-native-vector-icons/ionicons/static';
import { router } from '../navigation/router';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Accordion } from '../components/Accordion';
import { AppImage } from '../components/AppImage';
import { BannerCarousel } from '../components/BannerCarousel';
import { ProductRail } from '../components/ProductCard';
import { TopBar } from '../components/TopBar';
import { Button, ErrorState, H2, Loading, SectionHeader, Small } from '../components/ui';
import { AiFab } from '../components/AiFab';
import { WhatsAppFab } from '../components/WhatsAppFab';
import { HOME_SECTION_CATEGORY, announcements, homeFaqs, howItWorks, trustBadges } from '../data/content';
import { useAsync } from '../hooks/useAsync';
import * as api from '../lib/api';
import { bannerImage, categoryImage } from '../lib/assets';
import { useStore } from '../store/StoreProvider';
import { colors, radius, shadow, space } from '../theme';

export default function Home() {
  const { userId } = useStore();
  const { width } = useWindowDimensions();
  const home = useAsync(() => api.getHome(userId), [userId]);
  const refreshHome = () => api.getHome(userId, true).then(home.setData).catch(() => undefined);
  const sections = useAsync(() => api.getSections(HOME_SECTION_CATEGORY).catch(() => []), []);

  if (home.loading && !home.data) return (<><TopBar /><Loading label="Loading Right Human…" /></>);
  if (home.error && !home.data) return (<><TopBar /><ErrorState message={home.error} onRetry={home.reload} /></>);
  const d = home.data!;

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <TopBar />
      <ScrollView
        contentContainerStyle={{ paddingBottom: 100 }}
        refreshControl={<RefreshControl refreshing={home.refreshing} onRefresh={() => { refreshHome(); sections.reload(); }} tintColor={colors.primary} />}
      >
        <View style={styles.strip}>
          <Ionicons name="sparkles" size={14} color={colors.white} />
          <Text style={styles.stripText} numberOfLines={1}>{announcements.join('   •   ')}</Text>
        </View>

        <View style={{ marginTop: space.lg }}>
          <BannerCarousel banners={d.topBanners} />
        </View>

        {sections.data?.length ? (
          <View style={{ marginTop: space.xl }}>
            <SectionHeader title="Shop by business" subtitle="Machines and kits to start earning" action="All" onAction={() => router.push('/categories')} />
            <FlatList
              horizontal
              data={sections.data}
              keyExtractor={(s) => `${s.id}`}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: space.lg, gap: space.md }}
              renderItem={({ item }) => (
                <Pressable onPress={() => router.push({ pathname: '/section/[slug]', params: { slug: item.slug, title: item.name } })} style={styles.tile} accessibilityRole="button" accessibilityLabel={item.name}>
                  <View style={styles.tileImage}>
                    <AppImage uri={categoryImage(item.image)} style={{ width: 64, height: 64 }} />
                  </View>
                  <Text style={styles.tileText} numberOfLines={2}>{item.name}</Text>
                </Pressable>
              )}
            />
          </View>
        ) : null}

        <Pressable onPress={() => router.navigate('/videos')} style={[styles.cta, { backgroundColor: colors.primary }]} accessibilityRole="button">
          <View style={{ flex: 1 }}>
            <Text style={styles.ctaEyebrow}>VIDEOS</Text>
            <Text style={styles.ctaTitle}>See the machines at work</Text>
            <Text style={styles.ctaText}>Short videos of Right Human machines and businesses.</Text>
            <View style={styles.ctaBtn}>
              <Text style={styles.ctaBtnText}>Watch videos</Text>
              <Ionicons name="arrow-forward" size={16} color={colors.primary} />
            </View>
          </View>
          <Ionicons name="play-circle" size={72} color="rgba(255,255,255,0.18)" style={{ position: 'absolute', right: 14, top: 14 }} />
        </Pressable>

        <ProductRail title="Today's deals" subtitle="Limited-time prices" products={d.todayDeals} onViewAll={() => router.push({ pathname: '/list/[kind]', params: { kind: 'today' } })} />

        <View style={{ marginTop: space.xl }}>
          <SectionHeader title="How it works" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.lg, gap: space.md }}>
            {howItWorks.map((s, i) => (
              <View key={s.title} style={styles.step}>
                <View style={styles.stepIcon}><Ionicons name={s.icon} size={22} color={colors.primary} /></View>
                <Text style={styles.stepNo}>STEP {i + 1}</Text>
                <Text style={styles.stepTitle}>{s.title}</Text>
                <Small style={{ color: colors.muted }}>{s.text}</Small>
              </View>
            ))}
          </ScrollView>
        </View>

        <ProductRail title="Best sellers" products={d.best} onViewAll={() => router.push({ pathname: '/list/[kind]', params: { kind: 'best' } })} />

        {d.centerBanners.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.lg, gap: space.md, marginTop: space.xl }}>
            {d.centerBanners.map((b, i) => (
              <AppImage key={`${b}-${i}`} uri={bannerImage(b)} style={{ width: width * 0.78, height: (width * 0.78) / 2, borderRadius: radius.lg }} fit="cover" />
            ))}
          </ScrollView>
        ) : null}

        <Pressable onPress={() => router.push('/consult')} style={[styles.cta, { backgroundColor: colors.accentSoft, borderWidth: 1, borderColor: '#fed7aa' }]} accessibilityRole="button">
          <View style={styles.consultIcon}><Ionicons name="headset" size={26} color={colors.white} /></View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.ctaTitle, { color: colors.ink, fontSize: 17 }]}>Talk to a business expert</Text>
            <Small style={{ color: colors.text }}>Free call or WhatsApp. Get the right machine, price and setup plan.</Small>
          </View>
          <Ionicons name="chevron-forward" size={22} color={colors.accent} />
        </Pressable>

        <ProductRail title="New arrivals" products={d.newArrivals} onViewAll={() => router.push({ pathname: '/list/[kind]', params: { kind: 'new' } })} />
        <ProductRail title="Featured" products={d.featured} onViewAll={() => router.push({ pathname: '/list/[kind]', params: { kind: 'featured' } })} />

        <View style={{ marginTop: space.xl, paddingHorizontal: space.lg }}>
          <H2>Why Right Human</H2>
          <View style={styles.trustGrid}>
            {trustBadges.map((t) => (
              <View key={t.title} style={styles.trust}>
                <Ionicons name={t.icon} size={22} color={colors.primary} />
                <Text style={styles.trustText}>{t.title}</Text>
              </View>
            ))}
          </View>
        </View>

        {d.bottomBanners.length ? (
          <View style={{ marginTop: space.xl, paddingHorizontal: space.lg, gap: space.md }}>
            {d.bottomBanners.map((b, i) => (
              <AppImage key={`${b}-${i}`} uri={bannerImage(b)} style={{ width: '100%', aspectRatio: 2.4, borderRadius: radius.lg }} fit="cover" />
            ))}
          </View>
        ) : null}

        <View style={{ marginTop: space.xl, paddingHorizontal: space.lg }}>
          <H2>Questions? We've got answers</H2>
          <Accordion items={homeFaqs} />
          <Button title="See all FAQs" variant="ghost" onPress={() => router.push('/faqs')} style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} />
        </View>
      </ScrollView>
      <AiFab />
      <WhatsAppFab />
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.primaryDark, paddingHorizontal: space.lg, paddingVertical: 8 },
  stripText: { color: colors.white, fontSize: 12, fontWeight: '600', flex: 1 },
  tile: { width: 88, alignItems: 'center' },
  tileImage: { width: 80, height: 80, borderRadius: 40, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.primaryLine, overflow: 'hidden' },
  tileText: { marginTop: 6, fontSize: 12, fontWeight: '600', color: colors.ink, textAlign: 'center' },
  cta: { marginHorizontal: space.lg, marginTop: space.xl, borderRadius: radius.xl, padding: space.xl, flexDirection: 'row', alignItems: 'center', gap: space.md, overflow: 'hidden' },
  ctaEyebrow: { color: '#ffc2a6', fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  ctaTitle: { color: colors.white, fontSize: 20, fontWeight: '800', marginTop: 4 },
  ctaText: { color: '#ffe2d4', fontSize: 13, marginTop: 6, lineHeight: 19 },
  ctaBtn: { marginTop: space.lg, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.white, paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.pill },
  ctaBtnText: { color: colors.primary, fontWeight: '800', fontSize: 14 },
  consultIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  step: { width: 180, backgroundColor: colors.white, borderRadius: radius.lg, padding: space.lg, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, ...shadow },
  stepIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  stepNo: { marginTop: 10, fontSize: 11, fontWeight: '800', color: colors.primary, letterSpacing: 0.5 },
  stepTitle: { fontSize: 15, fontWeight: '700', color: colors.ink, marginVertical: 4 },
  trustGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.md },
  trust: { width: '48%', flexGrow: 1, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.white, borderRadius: radius.md, padding: space.md, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  trustText: { fontSize: 13, fontWeight: '600', color: colors.ink, flex: 1 },
});
