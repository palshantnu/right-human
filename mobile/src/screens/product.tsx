/** Product page: gallery, price, options, offers, details, video, similar products, sticky CTA bar. */
import { useI18n } from '../lib/i18n';
import { Ionicons } from '@react-native-vector-icons/ionicons/static';
import { router, useParams } from '../navigation/router';
import { ScreenOptions } from '../navigation/ScreenOptions';
import { useEffect, useRef, useState } from 'react';
import { FlatList, Linking, Pressable, ScrollView, Share, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppImage } from '../components/AppImage';
import { HtmlView } from '../components/HtmlView';
import { ImageViewer } from '../components/ImageViewer';
import { Price } from '../components/Price';
import { ProductRail } from '../components/ProductCard';
import { Badge, Button, Chip, ErrorState, H2, IconButton, Loading, Small } from '../components/ui';
import { trustBadges } from '../data/content';
import { useAsync } from '../hooks/useAsync';
import { AiFab } from '../components/AiFab';
import { WhatsAppFab } from '../components/WhatsAppFab';
import { useWhatsApp } from '../hooks/useWhatsApp';
import * as api from '../lib/api';
import { productImage, videoUrl, youtubeThumb } from '../lib/assets';
import { authStorage } from '../lib/auth-storage';
import { config } from '../lib/config';
import { formatINR } from '../lib/format';
import { useStore } from '../store/StoreProvider';
import { colors, radius, space } from '../theme';

export default function ProductScreen() {
  const { id, staff } = useParams<{ id: string; staff?: string }>();
  const variantId = Number(id);
  const { userId, addToCart, toggleWishlist, inWishlist, requireLogin } = useStore();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const wa = useWhatsApp();
  const { lang, th } = useI18n();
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
  const thumb = youtubeThumb(p.video);
  const gallery = images.length ? images : [{ file: p.image ?? '', slot: 1 }];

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
                onPress={() => Share.share({ message: `${p.name} – ${formatINR(p.price)}\n${config.siteUrl}/product/show/${p.variant_id}` })}
              />
              <IconButton icon="bag-handle-outline" label="Cart" onPress={() => router.push('/cart')} />
            </View>
          ),
        }}
      />
      <ScrollView contentContainerStyle={{ paddingBottom: 120 + insets.bottom }}>
        <View>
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
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.thumbs}>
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

        <View style={styles.section}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.md }}>
            <H2 style={{ flex: 1 }}>{p.name}</H2>
            <IconButton
              icon={saved ? 'heart' : 'heart-outline'}
              color={saved ? colors.brand : colors.ink}
              label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
              onPress={async () => {
                await toggleWishlist(p);
                q.reload();
              }}
            />
          </View>
          {p.brand ? <Small style={{ color: colors.muted }}>Brand: {p.brand}</Small> : null}
          <View style={{ marginTop: space.md }}>
            <Price price={p.price} mrp={p.mrp} size="lg" />
            <Small style={{ color: colors.muted, marginTop: 2 }}>Inclusive of all taxes</Small>
          </View>
          {p.advance_amount > 0 ? (
            <View style={styles.advance}>
              <Ionicons name="wallet-outline" size={18} color={colors.primary} />
              <Text style={styles.advanceText}>Book now with just <Text style={{ fontWeight: '800' }}>{formatINR(p.advance_amount)}</Text> advance, pay the rest on delivery.</Text>
            </View>
          ) : null}
          <Text style={[styles.stock, { color: inStock ? colors.success : colors.danger }]}>
            <Ionicons name={inStock ? 'checkmark-circle' : 'close-circle'} size={15} /> {inStock ? 'In stock, ready to ship' : 'Currently out of stock'}
          </Text>
        </View>

        {attributes.length > 1 ? (
          <View style={styles.section}>
            <Text style={styles.label}>Choose option</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
              {attributes.map((a) => (
                <Chip key={`${a.variant_id}-${a.label}`} label={a.label} active={a.active || a.variant_id === p.variant_id} onPress={() => a.variant_id !== p.variant_id && router.replace(`/product/${a.variant_id}`)} />
              ))}
            </View>
          </View>
        ) : null}

        {coupons.length ? (
          <View style={[styles.section, styles.offers]}>
            <Text style={[styles.label, { color: colors.accentDark }]}><Ionicons name="pricetag" size={14} /> Offers for you</Text>
            {coupons.slice(0, 3).map((c) => (
              <Small key={c.id} style={{ marginTop: 4 }}>
                Use <Text style={{ fontWeight: '800', color: colors.ink }}>{c.code}</Text>: {c.type === 'fixed' ? formatINR(c.value) : `${c.value}%`} off on orders above {formatINR(c.minimum)}
              </Small>
            ))}
          </View>
        ) : null}

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.lg, gap: space.sm, marginTop: space.lg }}>
          {trustBadges.map((t) => (
            <View key={t.title} style={styles.trust}>
              <Ionicons name={t.icon} size={20} color={colors.primary} />
              <Text style={styles.trustText}>{t.title}</Text>
            </View>
          ))}
        </ScrollView>

        {video ? (
          <Pressable onPress={() => Linking.openURL(video)} style={[styles.section, styles.video]} accessibilityRole="button" accessibilityLabel="Watch product video">
            {thumb ? <AppImage uri={thumb} style={StyleSheet.absoluteFill} fit="cover" /> : null}
            <View style={styles.videoOverlay}>
              <Ionicons name="play-circle" size={56} color={colors.white} />
              <Text style={{ color: colors.white, fontWeight: '800', marginTop: 4 }}>Know it all – watch now</Text>
            </View>
          </Pressable>
        ) : null}

        {p.description || p.specifications ? (
          <View style={styles.section}>
            <View style={styles.tabs}>
              {p.description ? <Chip label="Description" active={tab === 'description'} onPress={() => setTab('description')} /> : null}
              {p.specifications ? <Chip label="Specifications" active={tab === 'specs' || !p.description} onPress={() => setTab('specs')} /> : null}
            </View>
            <HtmlView key={`${tab}-${lang}`} html={th((tab === 'description' && p.description) || p.specifications || p.description || '')} />
          </View>
        ) : null}

        <Pressable onPress={() => wa.open(`${config.siteUrl}/product/show/${p.variant_id}`)} style={[styles.section, styles.ask]} accessibilityRole="button">
          <Ionicons name="logo-whatsapp" size={24} color={colors.whatsapp} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: '700', color: colors.ink }}>Have a question about this machine?</Text>
            <Small style={{ color: colors.muted }}>Ask our expert on WhatsApp</Small>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.muted} />
        </Pressable>

        <ProductRail title="You may also like" products={similar} />
      </ScrollView>

      <View style={[styles.cta, { paddingBottom: insets.bottom + 10 }]}>
        <Button
          title="Add to cart"
          variant="outline"
          icon="bag-add-outline"
          disabled={!inStock}
          loading={adding}
          style={{ flex: 1 }}
          onPress={async () => {
            setAdding(true);
            await addToCart(p);
            setAdding(false);
          }}
        />
        <Button title={p.advance_amount > 0 ? `Book at ${formatINR(p.advance_amount)}` : 'Buy now'} variant="accent" disabled={!inStock} style={{ flex: 1 }} onPress={buyNow} />
      </View>

      {/* Floating WhatsApp (old app): sends this product's link, kept above the Add to cart / Buy bar */}
      <AiFab bottom={insets.bottom + 88 + 66} />
      <WhatsAppFab message={`${config.siteUrl}/product/show/${p.variant_id}`} bottom={insets.bottom + 88} />
    </View>
  );
}

const styles = StyleSheet.create({
  dots: { position: 'absolute', bottom: 10, alignSelf: 'center', flexDirection: 'row', gap: 6 },
  thumbs: { gap: space.sm, paddingHorizontal: space.lg, paddingTop: space.sm },
  thumb: { width: 60, height: 60, borderRadius: radius.sm, borderWidth: 2, borderColor: colors.line, overflow: 'hidden', backgroundColor: colors.surface },
  thumbOn: { borderColor: colors.primary },
  thumbImg: { width: '100%', height: '100%' },
  zoomHint: { position: 'absolute', top: 12, right: 12, backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: 14, padding: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.primaryLine },
  dotActive: { width: 18, backgroundColor: colors.primary },
  section: { paddingHorizontal: space.lg, marginTop: space.lg },
  label: { fontWeight: '700', color: colors.ink, marginBottom: space.sm, fontSize: 14 },
  advance: { marginTop: space.md, flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: colors.primarySoft, padding: space.md, borderRadius: radius.md },
  advanceText: { flex: 1, color: colors.primaryDark, fontSize: 13, lineHeight: 19 },
  stock: { marginTop: space.md, fontSize: 13, fontWeight: '700' },
  offers: { marginHorizontal: space.lg, paddingVertical: space.md, borderRadius: radius.md, borderWidth: 1, borderStyle: 'dashed', borderColor: '#fdba74', backgroundColor: colors.accentSoft },
  trust: { alignItems: 'center', width: 96, padding: space.sm, borderRadius: radius.md, backgroundColor: colors.surface, gap: 4 },
  trustText: { fontSize: 11, fontWeight: '600', color: colors.ink, textAlign: 'center' },
  video: { marginHorizontal: space.lg, paddingHorizontal: 0, height: 190, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.ink },
  videoOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.35)' },
  tabs: { flexDirection: 'row', gap: space.sm, marginBottom: space.md },
  ask: { marginHorizontal: space.lg, paddingVertical: space.md, flexDirection: 'row', alignItems: 'center', gap: space.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line },
  cta: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: space.md, paddingHorizontal: space.lg, paddingTop: 10, backgroundColor: colors.white, borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
});
