import { router } from '../navigation/router';
import { useEffect, useRef, useState } from 'react';
import { FlatList, Linking, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { appRouteFor, bannerImage } from '../lib/assets';
import type { Banner } from '../lib/types';
import { colors, radius, space } from '../theme';
import { AppImage } from './AppImage';

/** Full-width banner slider with dots and autoplay (top banners from /index) */
export function BannerCarousel({ banners, ratio = 2.2 }: { banners: Banner[]; ratio?: number }) {
  const { width } = useWindowDimensions();
  const w = width - space.lg * 2;
  const ref = useRef<FlatList<Banner>>(null);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (banners.length < 2) return;
    const t = setInterval(() => {
      setIndex((i) => {
        const next = (i + 1) % banners.length;
        ref.current?.scrollToOffset({ offset: next * (w + space.md), animated: true });
        return next;
      });
    }, 4500);
    return () => clearInterval(t);
  }, [banners.length, w]);

  if (!banners.length) return null;

  const open = (b: Banner) => {
    const route = appRouteFor(b.link);
    if (route) router.push(route as never);
    else if (b.link && /^https?:\/\//.test(b.link)) Linking.openURL(b.link);
  };

  return (
    <View>
      <FlatList
        ref={ref}
        horizontal
        data={banners}
        keyExtractor={(b, i) => `${b.image}-${i}`}
        snapToInterval={w + space.md}
        decelerationRate="fast"
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: space.lg, gap: space.md }}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / (w + space.md)))}
        renderItem={({ item, index: i }) => (
          <Pressable onPress={() => open(item)} accessibilityRole="imagebutton" accessibilityLabel={`Offer ${i + 1}`}>
            <AppImage uri={bannerImage(item.image)} style={{ width: w, height: w / ratio, borderRadius: radius.lg }} fit="cover" />
          </Pressable>
        )}
      />
      {banners.length > 1 ? (
        <View style={styles.dots}>
          {banners.map((b, i) => (
            <View key={`${b.image}-${i}`} style={[styles.dot, i === index && styles.dotActive]} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 10 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.primaryLine },
  dotActive: { width: 18, backgroundColor: colors.primary },
});
