/**
 * Home (marketplace layout): business circles, banner slider, quick tiles, deal of the day with a
 * countdown, best-seller 2×2 block, expert + videos tiles, product rails, how it works, trust and FAQs.
 * White blocks sit on the grey background, separated by small gaps.
 */
import { Ionicons } from '@react-native-vector-icons/ionicons/static';
import { useEffect, useState, type ReactNode } from 'react';
import { router } from '../navigation/router';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Accordion } from '../components/Accordion';
import { AppImage } from '../components/AppImage';
import { BannerCarousel } from '../components/BannerCarousel';
import { openProduct, ProductCard, ProductRail } from '../components/ProductCard';
import { TopBar } from '../components/TopBar';
import { Block, Button, ErrorState, Loading, SectionHeader, type IconName } from '../components/ui';
import { AiFab } from '../components/AiFab';
import { WhatsAppFab } from '../components/WhatsAppFab';
import { HOME_SECTION_CATEGORY, announcements, homeFaqs, howItWorks, trustBadges } from '../data/content';
import { useAsync } from '../hooks/useAsync';
import * as api from '../lib/api';
import { bannerImage, categoryImage, productImage } from '../lib/assets';
import { formatINR } from '../lib/format';
import { useT } from '../lib/i18n';
import type { Product } from '../lib/types';
import { useStore } from '../store/StoreProvider';
import { colors, radius, space } from '../theme';

const QUICK: { label: string; icon: IconName; tint: string; bg: string; href: string }[] = [
  { label: "Today's deals", icon: 'flash', tint: '#c2410c', bg: '#fff1e6', href: '/list/today' },
  { label: 'Best sellers', icon: 'trophy', tint: '#a16207', bg: '#fef7dc', href: '/list/best' },
  { label: 'New arrivals', icon: 'sparkles', tint: '#7c3aed', bg: '#f3edff', href: '/list/new' },
  { label: 'Featured', icon: 'star', tint: '#db2777', bg: '#fdeef5', href: '/list/featured' },
  { label: 'Ask AI', icon: 'chatbubble-ellipses', tint: '#2563eb', bg: '#eef4ff', href: '/ai' },
  { label: 'Videos', icon: 'play-circle', tint: '#dc2626', bg: '#fdecec', href: '/videos' },
  { label: 'Expert call', icon: 'headset', tint: '#047857', bg: '#e7f6ee', href: '/consult' },
  { label: 'All shop', icon: 'grid', tint: '#334155', bg: '#eef1f5', href: '/categories' },
];

export default function Home() {
  const { userId } = useStore();
  const t = useT();
  const { width } = useWindowDimensions();
  const home = useAsync(() => api.getHome(userId), [userId]);
  const refreshHome = () => api.getHome(userId, true).then(home.setData).catch(() => undefined);
  const sections = useAsync(() => api.getSections(HOME_SECTION_CATEGORY).catch(() => []), []);
  // "All products" at the end of Home (old app): shows more as the customer scrolls down
  const [shown, setShown] = useState(10);

  if (home.loading && !home.data) return (<><TopBar /><Loading label="Loading Right Human…" /></>);
  if (home.error && !home.data) return (<><TopBar /><ErrorState message={home.error} onRetry={home.reload} /></>);
  const d = home.data!;
  const deals = d.todayDeals.length ? d.todayDeals : d.featured;

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <TopBar />
      <ScrollView
        contentContainerStyle={{ paddingBottom: 100 }}
        scrollEventThrottle={250}
        onScroll={({ nativeEvent: e }) => {
          if (e.layoutMeasurement.height + e.contentOffset.y >= e.contentSize.height - 900 && shown < d.allProducts.length) setShown((n) => n + 10);
        }}
        refreshControl={<RefreshControl refreshing={home.refreshing} onRefresh={() => { refreshHome(); sections.reload(); }} tintColor={colors.primary} />}
      >
        {/* Shop by business: two rows of tiles right under the header, scrolls sideways */}
        {sections.data?.length ? (
          <View style={styles.circles}>
            <View style={styles.circlesHead}>
              <Text style={styles.circlesTitle}>{t('Shop by business')}</Text>
              <Pressable onPress={() => router.navigate('/categories')} hitSlop={8} accessibilityRole="link" style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                <Text style={styles.circlesAll}>{t('See all')}</Text>
                <Ionicons name="chevron-forward" size={14} color={colors.primary} />
              </Pressable>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.md, gap: space.sm }}>
              {pairs(sections.data).map((col, ci) => (
                <View key={ci} style={{ gap: space.md }}>
                  {col.map((item) => (
                    <Pressable key={item.id} onPress={() => router.push({ pathname: '/section/[slug]', params: { slug: item.slug, title: item.name } })} style={styles.circle} accessibilityRole="button" accessibilityLabel={item.name}>
                      <View style={styles.circleImage}>
                        <AppImage uri={categoryImage(item.image)} style={{ width: '100%', height: '100%' }} />
                      </View>
                      <Text style={styles.circleText} numberOfLines={2}>{t(item.name)}</Text>
                    </Pressable>
                  ))}
                </View>
              ))}
            </ScrollView>
          </View>
        ) : null}

        <View style={styles.bannerBlock}>
          <BannerCarousel banners={d.topBanners} />
          <View style={styles.strip}>
            {announcements.slice(0, 3).map((a, i) => (
              <View key={a} style={[styles.stripItem, i > 0 && styles.stripDivider]}>
                <Ionicons name={(['school-outline', 'shield-checkmark-outline', 'car-outline'] as IconName[])[i]} size={16} color={colors.primary} />
                <Text style={styles.stripText} numberOfLines={2}>{t(a)}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Quick tiles: 4 × 2 grid */}
        <Block>
          <View style={styles.quickGrid}>
            {QUICK.map((q) => (
              <Pressable key={q.label} onPress={() => (q.href === '/videos' || q.href === '/categories' ? router.navigate(q.href) : router.push(q.href))} style={styles.quick} accessibilityRole="button" accessibilityLabel={q.label}>
                <View style={[styles.quickIcon, { backgroundColor: q.bg }]}>
                  <Ionicons name={q.icon} size={24} color={q.tint} />
                </View>
                <Text style={styles.quickText} numberOfLines={2}>{t(q.label)}</Text>
              </Pressable>
            ))}
          </View>
        </Block>

        {/* Deal of the day: coloured block with a countdown to midnight */}
        {deals.length ? (
          <View style={styles.deal}>
            <View style={styles.dealHead}>
              <View style={{ flex: 1 }}>
                <Text style={styles.dealTitle}>{t('Deal of the day')}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
                  <Ionicons name="time-outline" size={14} color={colors.white} />
                  <Countdown />
                </View>
              </View>
              <Pressable onPress={() => router.push({ pathname: '/list/[kind]', params: { kind: d.todayDeals.length ? 'today' : 'featured' } })} style={styles.dealAll} accessibilityRole="link">
                <Text style={styles.dealAllText}>{t('View all')}</Text>
              </Pressable>
            </View>
            <ProductRail title="" products={deals} style={styles.dealRail} />
          </View>
        ) : null}

        {/* Best sellers: 2 × 2 block */}
        {d.best.length ? (
          <Block>
            <SectionHeader title="Best sellers" subtitle="Most bought by new business owners" action="View all" onAction={() => router.push({ pathname: '/list/[kind]', params: { kind: 'best' } })} />
            <View style={styles.grid4}>
              {d.best.slice(0, 4).map((p) => <MiniTile key={p.variant_id} p={p} width={(width - space.lg * 2 - space.sm) / 2} />)}
            </View>
          </Block>
        ) : null}

        {d.centerBanners.length ? (
          <Block>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.lg, gap: space.sm }}>
              {d.centerBanners.map((b, i) => (
                <AppImage key={`${b}-${i}`} uri={bannerImage(b)} style={{ width: width * 0.8, height: (width * 0.8) / 2, borderRadius: radius.md }} fit="cover" />
              ))}
            </ScrollView>
          </Block>
        ) : null}

        {/* Expert + videos: two tiles side by side */}
        <Block>
          <View style={{ flexDirection: 'row', gap: space.sm, paddingHorizontal: space.lg }}>
            <Pressable onPress={() => router.push('/consult')} style={[styles.duo, { backgroundColor: '#e7f6ee' }]} accessibilityRole="button">
              <View style={[styles.duoIcon, { backgroundColor: colors.success }]}><Ionicons name="headset" size={20} color={colors.white} /></View>
              <Text style={styles.duoTitle}>{t('Talk to an expert')}</Text>
              <Text style={styles.duoText} numberOfLines={2}>{t('Free call or WhatsApp before you buy')}</Text>
              <Text style={[styles.duoLink, { color: colors.success }]}>{t('Call now')} →</Text>
            </Pressable>
            <Pressable onPress={() => router.navigate('/videos')} style={[styles.duo, { backgroundColor: colors.primarySoft }]} accessibilityRole="button">
              <View style={[styles.duoIcon, { backgroundColor: colors.primary }]}><Ionicons name="play" size={20} color={colors.white} /></View>
              <Text style={styles.duoTitle}>{t('See machines at work')}</Text>
              <Text style={styles.duoText} numberOfLines={2}>{t('Short videos of real businesses')}</Text>
              <Text style={[styles.duoLink, { color: colors.primary }]}>{t('Watch')} →</Text>
            </Pressable>
          </View>
        </Block>

        <ProductRail title="New arrivals" subtitle="Just added to the shop" products={d.newArrivals} onViewAll={() => router.push({ pathname: '/list/[kind]', params: { kind: 'new' } })} />
        <ProductRail title="Featured" products={d.featured} onViewAll={() => router.push({ pathname: '/list/[kind]', params: { kind: 'featured' } })} />

        {/* How it works: numbered timeline */}
        <Block>
          <SectionHeader title="How it works" subtitle="From choosing a machine to your first sale" />
          <View style={{ paddingHorizontal: space.lg }}>
            {howItWorks.map((s, i) => (
              <View key={s.title} style={styles.step}>
                <View style={{ alignItems: 'center' }}>
                  <View style={styles.stepNo}><Text style={styles.stepNoText}>{i + 1}</Text></View>
                  {i < howItWorks.length - 1 ? <View style={styles.stepLine} /> : null}
                </View>
                <View style={{ flex: 1, paddingBottom: space.lg }}>
                  <Text style={styles.stepTitle}>{t(s.title)}</Text>
                  <Text style={styles.stepText}>{t(s.text)}</Text>
                </View>
                <Ionicons name={s.icon} size={22} color={colors.primary} />
              </View>
            ))}
          </View>
        </Block>

        {d.bottomBanners.length ? (
          <Block style={{ paddingHorizontal: space.lg, gap: space.sm }}>
            {d.bottomBanners.map((b, i) => (
              <AppImage key={`${b}-${i}`} uri={bannerImage(b)} style={{ width: '100%', aspectRatio: 2.4, borderRadius: radius.md }} fit="cover" />
            ))}
          </Block>
        ) : null}

        {/* Trust row */}
        <Block>
          <SectionHeader title="Why Right Human" />
          <View style={styles.trustRow}>
            {trustBadges.slice(0, 4).map((b) => (
              <View key={b.title} style={styles.trust}>
                <View style={styles.trustIcon}><Ionicons name={b.icon} size={22} color={colors.primary} /></View>
                <Text style={styles.trustText} numberOfLines={2}>{t(b.title)}</Text>
              </View>
            ))}
          </View>
        </Block>

        <Block style={{ paddingHorizontal: space.lg }}>
          <Text style={styles.faqTitle}>{t("Questions? We've got answers")}</Text>
          <Accordion items={homeFaqs} />
          <Button title="See all FAQs" variant="ghost" onPress={() => router.push('/faqs')} style={{ alignSelf: 'flex-start', paddingHorizontal: 0 }} />
        </Block>

        {d.allProducts.length ? (
          <Block>
            <SectionHeader title="All products" subtitle={`${d.allProducts.length} ${t('products')}`} />
            <View style={styles.allGrid}>
              {pairRows(d.allProducts.slice(0, shown), (p) => <ProductCard key={p.variant_id} product={p} width={(width - space.lg * 2 - space.sm) / 2} />)}
            </View>
            {shown < d.allProducts.length ? (
              <Button title="Show more products" variant="outline" onPress={() => setShown((n) => n + 10)} style={{ marginHorizontal: space.lg, marginTop: space.md }} />
            ) : null}
          </Block>
        ) : null}
      </ScrollView>
      <AiFab />
      <WhatsAppFab />
    </View>
  );
}

/** Items as rows of two (for a 2-column grid inside a ScrollView) */
function pairRows<T>(list: T[], render: (x: T) => ReactNode) {
  const rows: ReactNode[] = [];
  for (let i = 0; i < list.length; i += 2) {
    rows.push(
      <View key={i} style={{ flexDirection: 'row', gap: space.sm }}>
        {list.slice(i, i + 2).map(render)}
      </View>,
    );
  }
  return rows;
}

/** [a,b,c,d,e] → [[a,b],[c,d],[e]] for a two-row sideways list (one row if there are few) */
function pairs<T>(list: T[]): T[][] {
  if (list.length <= 5) return list.map((x) => [x]);
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += 2) out.push(list.slice(i, i + 2));
  return out;
}

/** Image + name + price, used in the 2 × 2 best-seller block */
function MiniTile({ p, width }: { p: Product; width: number }) {
  const t = useT();
  return (
    <Pressable onPress={() => openProduct(p)} style={[styles.mini, { width }]} accessibilityRole="button" accessibilityLabel={`${p.name}, ${formatINR(p.price)}`}>
      <View style={styles.miniImage}>
        <AppImage uri={productImage(p.image)} style={{ width: '100%', height: '100%' }} label={p.name} />
      </View>
      <Text style={styles.miniName} numberOfLines={1}>{t(p.name)}</Text>
      <Text style={styles.miniPrice}>
        {p.discount >= 5 ? <Text style={{ color: colors.success }}>{t('Min.')} {p.discount}% {t('off')} · </Text> : null}
        {formatINR(p.price)}
      </Text>
    </Pressable>
  );
}

/** HH:MM:SS left until midnight; re-renders only itself every second */
function Countdown() {
  const left = () => {
    const now = new Date();
    const end = new Date(now);
    end.setHours(24, 0, 0, 0);
    return Math.max(0, Math.floor((end.getTime() - now.getTime()) / 1000));
  };
  const [s, setS] = useState(left);
  useEffect(() => {
    const id = setInterval(() => setS(left()), 1000);
    return () => clearInterval(id);
  }, []);
  const parts = [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map((n) => String(n).padStart(2, '0'));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }} accessibilityLabel={`Ends in ${parts.join(':')}`}>
      {parts.map((x, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
          <View style={styles.clock}><Text style={styles.clockText}>{x}</Text></View>
          {i < 2 ? <Text style={{ color: colors.white, fontWeight: '800' }}>:</Text> : null}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  circles: { backgroundColor: colors.white, paddingTop: space.md, paddingBottom: space.lg },
  circlesHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.lg, marginBottom: space.md },
  circlesTitle: { fontSize: 16, fontWeight: '800', color: colors.ink },
  circlesAll: { fontSize: 13, fontWeight: '700', color: colors.primary },
  circle: { width: 82, alignItems: 'center' },
  circleImage: { width: 74, height: 74, borderRadius: 20, backgroundColor: colors.well, overflow: 'hidden', borderWidth: 1, borderColor: colors.primaryLine },
  circleText: { marginTop: 6, fontSize: 11, lineHeight: 14, fontWeight: '600', color: colors.ink, textAlign: 'center' },
  bannerBlock: { backgroundColor: colors.white, paddingTop: space.sm, paddingBottom: space.md, marginTop: space.sm },
  strip: { flexDirection: 'row', marginHorizontal: space.lg, marginTop: space.md, backgroundColor: colors.primarySoft, borderRadius: radius.sm, paddingVertical: 8 },
  stripItem: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 8 },
  stripDivider: { borderLeftWidth: 1, borderColor: colors.primaryLine },
  stripText: { flex: 1, fontSize: 10, lineHeight: 13, fontWeight: '600', color: colors.primaryDark },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: space.sm, rowGap: space.md },
  quick: { width: '25%', alignItems: 'center', paddingHorizontal: 4 },
  quickIcon: { width: 54, height: 54, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  quickText: { marginTop: 6, fontSize: 11, lineHeight: 14, fontWeight: '600', color: colors.ink, textAlign: 'center' },
  deal: { backgroundColor: colors.header, marginTop: space.sm, paddingTop: space.lg },
  dealHead: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.lg, marginBottom: -space.sm },
  dealTitle: { color: colors.white, fontSize: 19, fontWeight: '800' },
  dealAll: { backgroundColor: colors.white, borderRadius: radius.sm, paddingHorizontal: 12, paddingVertical: 8 },
  dealAllText: { color: colors.primary, fontWeight: '800', fontSize: 12 },
  dealRail: { backgroundColor: 'transparent', marginTop: 0, paddingTop: space.md },
  clock: { backgroundColor: colors.white, borderRadius: 4, paddingHorizontal: 5, paddingVertical: 1 },
  clockText: { color: colors.header, fontWeight: '800', fontSize: 12, fontVariant: ['tabular-nums'] },
  grid4: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, paddingHorizontal: space.lg },
  mini: { borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, padding: 8 },
  miniImage: { aspectRatio: 1.1, backgroundColor: colors.well, borderRadius: radius.sm, overflow: 'hidden' },
  miniName: { marginTop: 6, fontSize: 12, fontWeight: '500', color: colors.ink },
  miniPrice: { marginTop: 2, fontSize: 13, fontWeight: '800', color: colors.ink },
  duo: { flex: 1, borderRadius: radius.md, padding: space.md },
  duoIcon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  duoTitle: { marginTop: space.sm, fontSize: 14, fontWeight: '800', color: colors.ink },
  duoText: { marginTop: 2, fontSize: 12, lineHeight: 16, color: colors.text },
  duoLink: { marginTop: space.sm, fontSize: 12, fontWeight: '800' },
  step: { flexDirection: 'row', gap: space.md },
  stepNo: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  stepNoText: { color: colors.white, fontWeight: '800', fontSize: 13 },
  stepLine: { width: 2, flex: 1, backgroundColor: colors.primaryLine, marginVertical: 2 },
  stepTitle: { fontSize: 15, fontWeight: '700', color: colors.ink, marginTop: 3 },
  stepText: { fontSize: 13, lineHeight: 18, color: colors.muted, marginTop: 2 },
  trustRow: { flexDirection: 'row', paddingHorizontal: space.sm },
  trust: { flex: 1, alignItems: 'center', paddingHorizontal: 4 },
  trustIcon: { width: 50, height: 50, borderRadius: 25, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  trustText: { marginTop: 6, fontSize: 11, lineHeight: 14, fontWeight: '600', color: colors.ink, textAlign: 'center' },
  allGrid: { paddingHorizontal: space.lg, gap: space.sm },
  faqTitle: { fontSize: 18, fontWeight: '800', color: colors.ink, marginBottom: space.sm },
});
