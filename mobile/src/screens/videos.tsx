/**
 * Videos tab: full-screen vertical reels, like the old app's ShortVideo screen
 * (same files: righthuman.in/public/videos/videohuman1.mp4, videohuman2.mp4).
 * Only the reel on screen plays; tap to pause, speaker button to mute.
 */
import { Ionicons } from '@react-native-vector-icons/ionicons/static';
import { useIsFocused } from '@react-navigation/native';
import { useCallback, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import Video from 'react-native-video';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { reels } from '../data/content';
import { config } from '../lib/config';
import { colors, radius, space } from '../theme';

type Reel = (typeof reels)[number];

export default function Videos() {
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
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
    ({ item, index }: { item: Reel; index: number }) => (
      <Pressable style={{ height, backgroundColor: '#000' }} onPress={() => setPaused((p) => !p)} accessibilityLabel={paused ? 'Play video' : 'Pause video'}>
        <Video
          source={{ uri: `${config.publicUrl}/${item.file}` }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
          repeat
          muted={muted}
          paused={!focused || index !== active || paused}
          playInBackground={false}
        />
        {index === active && paused ? (
          <View style={styles.center} pointerEvents="none">
            <Ionicons name="play" size={64} color="rgba(255,255,255,0.85)" />
          </View>
        ) : null}
      </Pressable>
    ),
    [height, active, paused, muted, focused],
  );

  return (
    <View style={styles.root} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
      {height > 0 ? (
        <FlatList
          data={reels}
          keyExtractor={(r) => r.id}
          renderItem={renderItem}
          pagingEnabled
          showsVerticalScrollIndicator={false}
          getItemLayout={(_, i) => ({ length: height, offset: height * i, index: i })}
          onViewableItemsChanged={onViewable}
          viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
          windowSize={3}
        />
      ) : null}

      <View style={[styles.top, { top: insets.top + space.sm }]} pointerEvents="box-none">
        <Text style={styles.title}>Videos</Text>
        <Pressable onPress={() => setMuted((m) => !m)} style={styles.iconBtn} accessibilityRole="button" accessibilityLabel={muted ? 'Unmute' : 'Mute'}>
          <Ionicons name={muted ? 'volume-mute' : 'volume-high'} size={20} color={colors.white} />
        </Pressable>
      </View>

      <View style={styles.dots} pointerEvents="none">
        {reels.map((r, i) => (
          <View key={r.id} style={[styles.dot, i === active && styles.dotActive]} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  top: { position: 'absolute', left: space.lg, right: space.lg, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { color: colors.white, fontSize: 20, fontWeight: '800' },
  iconBtn: { width: 40, height: 40, borderRadius: radius.pill, backgroundColor: 'rgba(0,0,0,0.35)', alignItems: 'center', justifyContent: 'center' },
  dots: { position: 'absolute', right: space.lg, top: '50%', gap: 6, transform: [{ translateY: -20 }] },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.5)' },
  dotActive: { height: 16, backgroundColor: colors.white },
});
