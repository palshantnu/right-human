/** Product page: gallery, price, options, offers, details, video, similar products, sticky CTA bar. */
import { useI18n } from '../lib/i18n';
import { Ionicons } from '@react-native-vector-icons/ionicons/static';
import { router, useParams } from '../navigation/router';
import { ScreenOptions } from '../navigation/ScreenOptions';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppImage } from '../components/AppImage';
import { HtmlView } from '../components/HtmlView';
import { ImageViewer } from '../components/ImageViewer';
import { ProductRail } from '../components/ProductCard';
import { Badge, Chip, ErrorState, IconButton, Loading, Pill, Small } from '../components/ui';
import { trustBadges } from '../data/content';
import { useAsync } from '../hooks/useAsync';
import { AiFab } from '../components/AiFab';
import { WhatsAppFab } from '../components/WhatsAppFab';
import { useWhatsApp } from '../hooks/useWhatsApp';
import * as api from '../lib/api';
import { productImage, videoUrl } from '../lib/assets';
import { InlineVideo } from '../components/InlineVideo';
import { shareWithImage } from '../lib/files';
import { authStorage } from '../lib/auth-storage';
import { config } from '../lib/config';
import { formatINR } from '../lib/format';
import { useStore } from '../store/StoreProvider';
import { colors, radius, shadowUp, space } from '../theme';

export default function ProductScreen() {
  const { id, staff } = useParams<{ id: string; staff?: string }>();
  const variantId = Number(id);
  const { userId, addToCart, toggleWishlist, inWishlist, requireLogin } = useStore();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const wa = useWhatsApp();
  const { lang, th, t } = useI18n();
  const q = useAsync(() => api.getProduct(variantId, userId ?? 0), [variantId, userId]);
  const [slide, setSlide] = useState(0);
  const [viewer, setViewer] = useState<number | null>(null);
  const pager = useRef<FlatList<{ file: string; slot: number }>>(null);
  const [tab, setTab] = useState<'description' | 'specs'>('description');
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    if (staff) authStorage.setStaff(String(staff));
  }, [staff]);

  if (q.loading && !q.data) return <Loading />;
  if (q.error || !q.data) return <ErrorState message={q.error ?? 'This product is not available.'} onRetry={q.reload} />;
  const { product: p, images, attributes, coupons, similar } = q.data;
  const saved = inWishlist(p.variant_id) || q.data.inWishlist;
  const inStock = p.stock === null || Number(p.stock) > 0;
  const video = videoUrl(p.video);
  const gallery = images.length ? images : [{ file: p.image ?? '', slot: 1 }];
  const off = p.mrp > p.price ? Math.round(((p.mrp - p.price) / p.mrp) * 100) : 0;

  const buyNow = () => {
    if (!requireLogin()) return;
    router.push({ pathname: '/checkout', params: { mode: 'direct', variant: String(p.variant_id), product: String(p.product_id) } });
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.white }}>
      <ScreenOptions
        options={{
          title: '',
          headerRight: () => (
            <View style={{ flexDirection: 'row' }}>
              <IconButton
                icon="share-social-outline"
                label="Share"
                onPress={() => shareWithImage(`${p.name} – ${formatINR(p.price)}\n${config.siteUrl}/product/show/${p.variant_id}`, productImage(p.image)).catch(() => undefined)}
              />
              <IconButton icon="bag-handle-outline" label="Cart" onPress={() => router.push('/cart')} />
            </View>
          ),
        }}
      />
      <ScrollView style={{ backgroundColor: colors.surface }} contentContainerStyle={{ paddingBottom: 90 + insets.bottom }}>
        <View style={{ backgroundColor: colors.white }}>
          <FlatList
            ref={pager}
            horizontal
            pagingEnabled
            getItemLayout={(_d, i) => ({ length: width, offset: width * i, index: i })}
            data={gallery}
            keyExtractor={(g, i) => `${g.file}-${i}`}
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(e) => setSlide(Math.round(e.nativeEvent.contentOffset.x / width))}
            renderItem={({ item, index }) => (
              <Pressable onPress={() => setViewer(index)} accessibilityRole="imagebutton" accessibilityLabel={`${p.name}: open photo to zoom`}>
                <AppImage uri={productImage(item.file, item.slot)} style={{ width, height: width * 0.9 }} label={p.name} />
              </Pressable>
            )}
          />
          <View style={styles.zoomHint} pointerEvents="none">
            <Ionicons name="expand-outline" size={14} color={colors.white} />
          </View>
          {p.discount >= 5 ? <View style={{ position: 'absolute', top: 12, left: 12 }}><Badge label={`${p.discount}% OFF`} /></View> : null}
          {gallery.length > 1 ? (
            <View style={styles.dots}>
              {gallery.map((g, i) => <View key={`${g.file}-${i}`} style={[styles.dot, i === slide && styles.dotActive]} />)}
            </View>
          ) : null}
        </View>
        {gallery.length > 1 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ backgroundColor: colors.white }} contentContainerStyle={styles.thumbs}>
            {gallery.map((g, i) => (
              <Pressable
                key={`t-${g.file}-${i}`}
                accessibilityRole="button"
                accessibilityLabel={`Photo ${i + 1}`}
                onPress={() => {
                  setSlide(i);
                  pager.current?.scrollToIndex({ index: i, animated: true });
                }}
                style={[styles.thumb, i === slide && styles.thumbOn]}
              >
                <AppImage uri={productImage(g.file, g.slot)} style={styles.thumbImg} />
              </Pressable>
            ))}
          </ScrollView>
        ) : null}
        <ImageViewer images={gallery.map((g) => productImage(g.file, g.slot)).filter((u): u is string => Boolean(u))} index={viewer} onClose={() => setViewer(null)} title={p.name} />

        <View style={styles.block}>
          {p.brand ? <Text style={styles.brand}>{p.brand}</Text> : null}
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.sm }}>
            <Text style={styles.name}>{t(p.name)}</Text>
            <IconButton
              icon={saved ? 'heart' : 'heart-outline'}
              color={saved ? colors.brand : colors.ink}
              label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
              style={styles.heart}
              onPress={async () => {
                await toggleWishlist(p);
                q.reload();
              }}
            />
          </View>
          <View style={styles.priceRow}>
            {off ? <Text style={styles.off}>↓{off}%</Text> : null}
            {off ? <Text style={styles.mrp}>{formatINR(p.mrp)}</Text> : null}
            <Text style={styles.price}>{formatINR(p.price)}</Text>
          </View>
          <Text style={styles.tax}>{t('Inclusive of all taxes')}</Text>
          <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.md, flexWrap: 'wrap' }}>
            <Pill label={inStock ? 'In stock' : 'Out of stock'} tone={inStock ? 'success' : 'muted'} icon={inStock ? 'checkmark-circle' : 'close-circle'} />
            <Pill label="Free setup training" tone="info" icon="school" />
            {off >= 30 ? <Pill label="Hot deal" tone="primary" icon="flash" /> : null}
          </View>
          {p.advance_amount > 0 ? (
            <View style={styles.advance}>
              <Ionicons name="flash" size={18} color={colors.primary} />
              <Text style={styles.advanceText}>{t('Book now with just')} <Text style={{ fontWeight: '800' }}>{formatINR(p.advance_amount)}</Text> {t('advance, pay the rest on delivery.')}</Text>
            </View>
          ) : null}
        </View>

        {attributes.length > 1 ? (
          <View style={styles.block}>
            <Text style={styles.label}>{t('Choose option')}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
              {attributes.map((a) => (
                <Chip key={`${a.variant_id}-${a.label}`} label={a.label} active={a.active || a.variant_id === p.variant_id} onPress={() => a.variant_id !== p.variant_id && router.replace(`/product/${a.variant_id}`)} />
              ))}
            </View>
          </View>
        ) : null}

        {coupons.length ? (
          <View style={styles.block}>
            <Text style={styles.label}>{t('Available offers')}</Text>
            {coupons.slice(0, 3).map((c) => (
              <View key={c.id} style={styles.offer}>
                <Ionicons name="pricetag" size={16} color={colors.success} style={{ marginTop: 1 }} />
                <Text style={styles.offerText}>
                  <Text style={{ fontWeight: '800', color: colors.ink }}>{t('Coupon')} {c.code}: </Text>
                  {c.type === 'fixed' ? formatINR(c.value) : `${c.value}%`} {t('off on orders above')} {formatINR(c.minimum)}
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        <View style={styles.block}>
          <Text style={styles.label}>{t('Services')}</Text>
          <View style={styles.services}>
            {trustBadges.map((b) => (
              <View key={b.title} style={styles.service}>
                <View style={styles.serviceIcon}><Ionicons name={b.icon} size={18} color={colors.primary} /></View>
                <Text style={styles.serviceText} numberOfLines={2}>{t(b.title)}</Text>
              </View>
            ))}
          </View>
        </View>

        {video ? (
          <View style={styles.block}>
            <Text style={styles.label}>{t('Watch it work')}</Text>
            <InlineVideo video={p.video} poster={productImage(p.image)} label={t('Know it all – watch now')} />
          </View>
        ) : null}

        {p.description || p.specifications ? (
          <View style={styles.block}>
            <View style={styles.tabs}>
              {p.description ? (
                <Pressable onPress={() => setTab('description')} style={[styles.tab, tab === 'description' && styles.tabOn]} accessibilityRole="tab" accessibilityState={{ selected: tab === 'description' }}>
                  <Text style={[styles.tabText, tab === 'description' && styles.tabTextOn]}>{t('Description')}</Text>
                </Pressable>
              ) : null}
              {p.specifications ? (
                <Pressable onPress={() => setTab('specs')} style={[styles.tab, (tab === 'specs' || !p.description) && styles.tabOn]} accessibilityRole="tab" accessibilityState={{ selected: tab === 'specs' || !p.description }}>
                  <Text style={[styles.tabText, (tab === 'specs' || !p.description) && styles.tabTextOn]}>{t('Specifications')}</Text>
                </Pressable>
              ) : null}
            </View>
            <HtmlView key={`${tab}-${lang}`} html={th((tab === 'description' && p.description) || p.specifications || p.description || '')} />
          </View>
        ) : null}

        <Pressable onPress={() => wa.open(`${config.siteUrl}/product/show/${p.variant_id}`)} style={[styles.block, styles.ask]} accessibilityRole="button">
          <View style={styles.askIcon}><Ionicons name="logo-whatsapp" size={22} color={colors.white} /></View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: '700', color: colors.ink }}>{t('Have a question about this machine?')}</Text>
            <Small style={{ color: colors.muted }}>Ask our expert on WhatsApp</Small>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.muted} />
        </Pressable>

        <ProductRail title="You may also like" products={similar} />
      </ScrollView>

      <View style={[styles.cta, { paddingBottom: insets.bottom }]}>
        <Pressable
          disabled={!inStock || adding}
          accessibilityRole="button"
          accessibilityState={{ disabled: !inStock, busy: adding }}
          style={({ pressed }) => [styles.ctaBtn, styles.ctaCart, { opacity: !inStock ? 0.5 : pressed ? 0.85 : 1 }]}
          onPress={async () => {
            setAdding(true);
            await addToCart(p);
            setAdding(false);
          }}
        >
          {adding ? <ActivityIndicator color={colors.ink} /> : (
            <>
              <Ionicons name="cart-outline" size={19} color={colors.ink} />
              <Text style={[styles.ctaText, { color: colors.ink }]}>{t('Add to cart')}</Text>
            </>
          )}
        </Pressable>
        <Pressable
          disabled={!inStock}
          accessibilityRole="button"
          accessibilityState={{ disabled: !inStock }}
          style={({ pressed }) => [styles.ctaBtn, styles.ctaBuy, { opacity: !inStock ? 0.5 : pressed ? 0.85 : 1 }]}
          onPress={buyNow}
        >
          <Ionicons name="flash" size={18} color={colors.white} />
          <Text style={[styles.ctaText, { color: colors.white }]} numberOfLines={1}>{p.advance_amount > 0 ? `${t('Book at')} ${formatINR(p.advance_amount)}` : t('Buy now')}</Text>
        </Pressable>
      </View>

      {/* Floating WhatsApp (old app): sends this product's link, kept above the Add to cart / Buy bar */}
      <AiFab bottom={insets.bottom + 72 + 66} product={{ variant_id: p.variant_id, name: p.name }} />
      <WhatsAppFab message={`${config.siteUrl}/product/show/${p.variant_id}`} bottom={insets.bottom + 72} />
    </View>
  );
}

const styles = StyleSheet.create({
  advance: { marginTop: space.md, flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: colors.primarySoft, padding: space.md, borderRadius: radius.md },
  advanceText: { flex: 1, color: colors.primaryDark, fontSize: 13, lineHeight: 19 },
  dots: { position: 'absolute', bottom: 10, alignSelf: 'center', flexDirection: 'row', gap: 6 },
  thumbs: { gap: space.sm, paddingHorizontal: space.lg, paddingVertical: space.sm },
  thumb: { width: 56, height: 56, borderRadius: radius.sm, borderWidth: 2, borderColor: colors.line, overflow: 'hidden', backgroundColor: colors.well },
  thumbOn: { borderColor: colors.primary },
  thumbImg: { width: '100%', height: '100%' },
  zoomHint: { position: 'absolute', top: 12, right: 12, backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: 14, padding: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.line },
  dotActive: { width: 18, backgroundColor: colors.primary },
  block: { backgroundColor: colors.white, paddingHorizontal: space.lg, paddingVertical: space.lg, marginTop: space.sm },
  brand: { fontSize: 13, fontWeight: '700', color: colors.primary, marginBottom: 2 },
  name: { flex: 1, fontSize: 17, lineHeight: 23, fontWeight: '600', color: colors.ink },
  heart: { marginTop: -6, marginRight: -6 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: space.md, flexWrap: 'wrap' },
  off: { fontSize: 22, fontWeight: '800', color: colors.success },
  mrp: { fontSize: 16, color: colors.muted, textDecorationLine: 'line-through' },
  price: { fontSize: 24, fontWeight: '800', color: colors.ink },
  tax: { fontSize: 12, color: colors.muted, marginTop: 2 },
  label: { fontWeight: '800', color: colors.ink, marginBottom: space.md, fontSize: 15 },
  offer: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  offerText: { flex: 1, fontSize: 13, lineHeight: 19, color: colors.text },
  services: { flexDirection: 'row', flexWrap: 'wrap', rowGap: space.md },
  service: { width: '33.3%', alignItems: 'center', paddingHorizontal: 4 },
  serviceIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  serviceText: { marginTop: 5, fontSize: 11, lineHeight: 14, fontWeight: '600', color: colors.ink, textAlign: 'center' },
  tabs: { flexDirection: 'row', borderBottomWidth: 1, borderColor: colors.line, marginBottom: space.md },
  tab: { paddingVertical: 10, marginRight: space.xl, borderBottomWidth: 3, borderColor: 'transparent', marginBottom: -1 },
  tabOn: { borderColor: colors.primary },
  tabText: { fontSize: 14, fontWeight: '700', color: colors.muted },
  tabTextOn: { color: colors.ink },
  ask: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  askIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#25D366', alignItems: 'center', justifyContent: 'center' },
  cta: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', backgroundColor: colors.white, ...shadowUp },
  ctaBtn: { flex: 1, height: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  ctaCart: { backgroundColor: colors.white, borderTopWidth: 1, borderColor: colors.line },
  ctaBuy: { backgroundColor: colors.primary },
  ctaText: { fontSize: 15, fontWeight: '800' },
});
