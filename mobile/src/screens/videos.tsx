/**
 * Videos tab: product videos from the gallery (galleryshow, same call as the old app), shown as
 * full-screen vertical reels with the linked product at the bottom.
 * Video is either a YouTube link (played in a YouTube embed) or an uploaded file (react-native-video).
 * Only the reel on screen plays; tap to pause, speaker button to mute.
 */
import { Ionicons } from '@react-native-vector-icons/ionicons/static';
import { useIsFocused } from '@react-navigation/native';
import { memo, useCallback, useRef, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Video from 'react-native-video';
import { WebView } from 'react-native-webview';
import { AppImage } from '../components/AppImage';
import { openProduct } from '../components/ProductCard';
import { Empty, ErrorState, Loading } from '../components/ui';
import { useAsync } from '../hooks/useAsync';
import * as api from '../lib/api';
import { productImage, videoUrl, youtubeId, youtubeThumb } from '../lib/assets';
import { config } from '../lib/config';
import { formatINR } from '../lib/format';
import type { Video as VideoItem } from '../lib/types';
import { colors, radius, space } from '../theme';

function youtubeHtml(id: string, muted: boolean) {
  const src = `https://www.youtube.com/embed/${id}?autoplay=1&playsinline=1&loop=1&playlist=${id}&controls=0&rel=0&modestbranding=1&mute=${muted ? 1 : 0}`;
  return `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;height:100%;background:#000}iframe{position:absolute;inset:0;width:100%;height:100%;border:0}</style></head><body><iframe src="${src}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></body></html>`;
}

const Reel = memo(function Reel({ item, height, playing, muted, onToggle }: {
  item: VideoItem; height: number; playing: boolean; muted: boolean; onToggle: () => void;
}) {
  const ytId = youtubeId(item.video);
  const fileUrl = ytId ? null : videoUrl(item.video);
  const poster = youtubeThumb(item.video) ?? productImage(item.product.image);
  const p = item.product;

  return (
    <View style={{ height, backgroundColor: '#000' }}>
      {ytId && playing ? (
        // YouTube can't be paused from outside the embed, so it only mounts while on screen.
        <WebView
          key={`${ytId}-${muted}`}
          source={{ html: youtubeHtml(ytId, muted), baseUrl: config.siteUrl }}
          style={StyleSheet.absoluteFill}
          allowsInlineMediaPlayback
          mediaPlaybackRequiresUserAction={false}
          javaScriptEnabled
          scrollEnabled={false}
        />
      ) : fileUrl ? (
        <Pressable style={StyleSheet.absoluteFill} onPress={onToggle} accessibilityLabel={playing ? 'Pause video' : 'Play video'}>
          <Video source={{ uri: fileUrl }} style={StyleSheet.absoluteFill} resizeMode="cover" repeat muted={muted} paused={!playing} playInBackground={false} poster={poster ?? undefined} />
        </Pressable>
      ) : (
        <Pressable style={StyleSheet.absoluteFill} onPress={onToggle}>
          <AppImage uri={poster} style={StyleSheet.absoluteFill} fit="cover" />
          <View style={styles.center}><Ionicons name="play" size={64} color="rgba(255,255,255,0.85)" /></View>
        </Pressable>
      )}

      <Pressable onPress={() => openProduct(p)} style={styles.product} accessibilityRole="button" accessibilityLabel={`View ${p.name}`}>
        <AppImage uri={productImage(p.image)} style={styles.productImg} label={p.name} />
        <View style={{ flex: 1 }}>
          {item.title ? <Text style={styles.title} numberOfLines={1}>{item.title}</Text> : null}
          <Text style={styles.productName} numberOfLines={1}>{p.name}</Text>
          <Text style={styles.price}>
            {formatINR(p.price)}
            {p.mrp > p.price ? <Text style={styles.mrp}>  {formatINR(p.mrp)}</Text> : null}
          </Text>
        </View>
        <View style={styles.viewBtn}><Text style={styles.viewBtnText}>View</Text></View>
      </Pressable>
    </View>
  );
});

export default function Videos() {
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const q = useAsync(() => api.getVideos(), []);
  const [height, setHeight] = useState(0);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);

  const onViewable = useRef(({ viewableItems }: { viewableItems: { index?: number | null }[] }) => {
    const first = viewableItems[0];
    if (first?.index != null) {
      setActive(first.index);
      setPaused(false);
    }
  }).current;

  const renderItem = useCallback(
    ({ item, index }: { item: VideoItem; index: number }) => (
      <Reel item={item} height={height} playing={focused && index === active && !paused} muted={muted} onToggle={() => setPaused((x) => !x)} />
    ),
    [height, active, paused, muted, focused],
  );

  const list = q.data ?? [];
  let body;
  if (q.loading && !q.data) body = <Loading label="Loading videos…" />;
  else if (q.error && !q.data) body = <ErrorState message={q.error} onRetry={q.reload} />;
  else if (!list.length) body = <Empty icon="play-circle-outline" title="No videos yet" text="Product videos will show here." action="Refresh" onAction={q.reload} />;

  // Videos start below the status bar (it stays a black strip with light icons) instead of running under it.
  return (
    <View style={[styles.root, { paddingTop: insets.top }, body ? { backgroundColor: colors.surface } : null]}>
      {focused && !body ? <StatusBar barStyle="light-content" /> : null}
      {!body ? (
        // Own bar above the video, so it never covers YouTube's title / controls.
        <View style={styles.top}>
          <Text style={styles.heading}>Videos</Text>
          <Pressable onPress={() => setMuted((m) => !m)} style={styles.iconBtn} accessibilityRole="button" accessibilityLabel={muted ? 'Unmute' : 'Mute'}>
            <Ionicons name={muted ? 'volume-mute' : 'volume-high'} size={20} color={colors.white} />
          </Pressable>
        </View>
      ) : null}
      <View style={{ flex: 1 }} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
        {body ?? (height > 0 ? (
          <FlatList
            data={list}
            keyExtractor={(v) => v.id}
            renderItem={renderItem}
            pagingEnabled
            showsVerticalScrollIndicator={false}
            getItemLayout={(_, i) => ({ length: height, offset: height * i, index: i })}
            onViewableItemsChanged={onViewable}
            viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
            windowSize={3}
            refreshControl={<RefreshControl refreshing={q.refreshing} onRefresh={q.refresh} tintColor={colors.white} />}
          />
        ) : null)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  top: { height: 52, paddingHorizontal: space.lg, backgroundColor: '#000', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heading: { color: colors.white, fontSize: 20, fontWeight: '800', textShadowColor: 'rgba(0,0,0,0.5)', textShadowRadius: 6 },
  iconBtn: { width: 40, height: 40, borderRadius: radius.pill, backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center', justifyContent: 'center' },
  product: {
    position: 'absolute', bottom: space.lg, left: space.md, right: space.md, flexDirection: 'row', alignItems: 'center', gap: space.md,
    padding: space.sm, borderRadius: radius.lg, backgroundColor: 'rgba(255,255,255,0.95)',
  },
  productImg: { width: 52, height: 52, borderRadius: radius.md },
  title: { fontSize: 12, color: colors.muted, fontWeight: '600' },
  productName: { fontSize: 14, color: colors.ink, fontWeight: '700' },
  price: { fontSize: 14, color: colors.primary, fontWeight: '800', marginTop: 2 },
  mrp: { fontSize: 12, color: colors.muted, fontWeight: '500', textDecorationLine: 'line-through' },
  viewBtn: { backgroundColor: colors.accent, paddingHorizontal: space.md, paddingVertical: space.sm, borderRadius: radius.pill },
  viewBtnText: { color: colors.white, fontWeight: '700', fontSize: 13 },
});
