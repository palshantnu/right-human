/** Learn: product videos (galleryshow), guides and help content. */
import { Ionicons } from '@react-native-vector-icons/ionicons/static';
import { router } from '../navigation/router';
import { FlatList, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { AppImage } from '../components/AppImage';
import { TopBar } from '../components/TopBar';
import { Card, Empty, H2, Loading, Small } from '../components/ui';
import { useAsync } from '../hooks/useAsync';
import * as api from '../lib/api';
import { productImage, videoUrl, youtubeThumb } from '../lib/assets';
import { formatINR } from '../lib/format';
import { useStore } from '../store/StoreProvider';
import { colors, radius, space } from '../theme';

const GUIDES = [
  { icon: 'book-outline' as const, title: 'Business guides', text: '399+ business ideas with investment and margins', onPress: () => router.push('/search') },
  { icon: 'help-buoy-outline' as const, title: 'FAQs', text: 'Orders, delivery, training and payments', onPress: () => router.push('/faqs') },
  { icon: 'headset-outline' as const, title: 'Ask an expert', text: 'Free advice on WhatsApp or call', onPress: () => router.push('/consult') },
];

export default function Learn() {
  const { userId } = useStore();
  const q = useAsync(() => api.getVideos(userId), [userId]);
  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <TopBar title="Learn" search={false} />
      <FlatList
        data={q.data ?? []}
        keyExtractor={(v, i) => `${v.id}-${i}`}
        contentContainerStyle={{ padding: space.lg, gap: space.md, paddingBottom: 40 }}
        ListHeaderComponent={
          <View style={{ gap: space.md, marginBottom: space.sm }}>
            {GUIDES.map((g) => (
              <Card key={g.title} onPress={g.onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                <View style={styles.icon}><Ionicons name={g.icon} size={22} color={colors.primary} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: '700', color: colors.ink }}>{g.title}</Text>
                  <Small style={{ color: colors.muted }}>{g.text}</Small>
                </View>
                <Ionicons name="chevron-forward" size={20} color={colors.muted} />
              </Card>
            ))}
            <H2 style={{ marginTop: space.md }}>Watch & learn</H2>
            <Small style={{ color: colors.muted }}>See the machines working before you buy.</Small>
          </View>
        }
        ListEmptyComponent={q.loading ? <Loading /> : <Empty icon="videocam-outline" title={q.error ?? 'No videos yet'} />}
        renderItem={({ item }) => {
          const url = videoUrl(item.video);
          const thumb = youtubeThumb(item.video) ?? productImage(item.product.image);
          return (
            <Card style={{ padding: 0, overflow: 'hidden' }}>
              <Pressable onPress={() => url && Linking.openURL(url)} accessibilityRole="button" accessibilityLabel={`Play video: ${item.title ?? item.product.name}`}>
                <AppImage uri={thumb} style={{ width: '100%', aspectRatio: 16 / 9 }} fit="cover" />
                {url ? <View style={styles.play}><Ionicons name="play" size={26} color={colors.white} /></View> : null}
              </Pressable>
              <Pressable onPress={() => router.push(`/product/${item.product.variant_id}`)} style={{ padding: space.md }}>
                <Text style={{ fontWeight: '700', color: colors.ink }} numberOfLines={2}>{item.title || item.product.name}</Text>
                <Small style={{ color: colors.primary, marginTop: 4, fontWeight: '700' }}>{item.product.name} · {formatINR(item.product.price)}  ›</Small>
              </Pressable>
            </Card>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  icon: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  play: { position: 'absolute', top: '50%', left: '50%', marginLeft: -28, marginTop: -28, width: 56, height: 56, borderRadius: 28, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' },
});
