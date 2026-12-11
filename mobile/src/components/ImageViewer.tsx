/**
 * Full-screen product photo viewer: pinch to zoom (up to 4x), drag when zoomed, double-tap to zoom
 * in/out, thumbnails to switch photos. Plain React Native (PanResponder + Animated), no native module.
 */
import { Ionicons } from '@react-native-vector-icons/ionicons/static';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Image, Modal, PanResponder, Pressable, ScrollView, StatusBar, StyleSheet, Text, View, useWindowDimensions, type GestureResponderEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, space } from '../theme';

const MAX = 4;
const DOUBLE = 2.5;

const dist = (e: GestureResponderEvent) => {
  const [a, b] = e.nativeEvent.touches;
  return Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY);
};

function ZoomImage({ uri, width, height }: { uri: string; width: number; height: number }) {
  const scale = useRef(new Animated.Value(1)).current;
  const tx = useRef(new Animated.Value(0)).current;
  const ty = useRef(new Animated.Value(0)).current;
  const s = useRef({ scale: 1, x: 0, y: 0, startScale: 1, startDist: 0, startX: 0, startY: 0, lastTap: 0 }).current;

  const clamp = (x: number, y: number, sc: number) => {
    const mx = ((sc - 1) * width) / 2;
    const my = ((sc - 1) * height) / 2;
    return [Math.max(-mx, Math.min(mx, x)), Math.max(-my, Math.min(my, y))];
  };
  const set = (sc: number, x: number, y: number, animate = false) => {
    const [cx, cy] = clamp(x, y, sc);
    s.scale = sc;
    s.x = cx;
    s.y = cy;
    if (animate) {
      Animated.parallel([
        Animated.spring(scale, { toValue: sc, useNativeDriver: true }),
        Animated.spring(tx, { toValue: cx, useNativeDriver: true }),
        Animated.spring(ty, { toValue: cy, useNativeDriver: true }),
      ]).start();
    } else {
      scale.setValue(sc);
      tx.setValue(cx);
      ty.setValue(cy);
    }
  };

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        // only take the gesture from the photo pager when zooming / zoomed in
        onMoveShouldSetPanResponder: (e, g) => e.nativeEvent.touches.length === 2 || (s.scale > 1 && (Math.abs(g.dx) > 2 || Math.abs(g.dy) > 2)),
        onPanResponderTerminationRequest: () => s.scale <= 1,
        onPanResponderGrant: (e) => {
          s.startScale = s.scale;
          s.startX = s.x;
          s.startY = s.y;
          s.startDist = e.nativeEvent.touches.length === 2 ? dist(e) : 0;
        },
        onPanResponderMove: (e, g) => {
          if (e.nativeEvent.touches.length === 2) {
            if (!s.startDist) {
              s.startDist = dist(e);
              s.startScale = s.scale;
              return;
            }
            const sc = Math.max(1, Math.min(MAX, (s.startScale * dist(e)) / s.startDist));
            set(sc, s.x, s.y);
          } else if (s.scale > 1) {
            set(s.scale, s.startX + g.dx, s.startY + g.dy);
          }
        },
        onPanResponderRelease: (_e, g) => {
          const tap = Math.abs(g.dx) < 6 && Math.abs(g.dy) < 6;
          if (tap) {
            const t = Date.now();
            if (t - s.lastTap < 280) {
              set(s.scale > 1 ? 1 : DOUBLE, 0, 0, true);
              s.lastTap = 0;
            } else s.lastTap = t;
          }
          if (s.scale < 1.05) set(1, 0, 0, true);
          s.startDist = 0;
        },
      }),
    [width, height], // eslint-disable-line react-hooks/exhaustive-deps
  );

  return (
    <View style={{ width, height, overflow: 'hidden' }} {...responder.panHandlers}>
      <Animated.View style={{ width, height, transform: [{ translateX: tx }, { translateY: ty }, { scale }] }}>
        <Image source={{ uri }} style={{ width, height }} resizeMode="contain" />
      </Animated.View>
    </View>
  );
}

export function ImageViewer({ images, index, onClose, title }: { images: string[]; index: number | null; onClose: () => void; title?: string }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [current, setCurrent] = useState(index ?? 0);
  useEffect(() => {
    if (index !== null) setCurrent(index);
  }, [index]);
  const imgH = height - insets.top - insets.bottom - 150;

  return (
    <Modal visible={index !== null} animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <StatusBar barStyle="light-content" />
      <View style={[styles.wrap, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <View style={styles.top}>
          <Text numberOfLines={1} style={styles.title}>
            {title ?? ''} {images.length > 1 ? `(${current + 1}/${images.length})` : ''}
          </Text>
          <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" hitSlop={12}>
            <Ionicons name="close" size={28} color={colors.white} />
          </Pressable>
        </View>
        {images[current] ? <ZoomImage key={current} uri={images[current]} width={width} height={imgH} /> : null}
        <Text style={styles.hint}>Pinch or double-tap to zoom</Text>
        {images.length > 1 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.thumbs}>
            {images.map((u, i) => (
              <Pressable key={`${u}-${i}`} onPress={() => setCurrent(i)} accessibilityLabel={`Photo ${i + 1}`} style={[styles.thumb, i === current && styles.thumbOn]}>
                <Image source={{ uri: u }} style={styles.thumbImg} resizeMode="contain" />
              </Pressable>
            ))}
          </ScrollView>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#000' },
  top: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.lg, height: 52, gap: space.md },
  title: { flex: 1, color: colors.white, fontSize: 15, fontWeight: '600' },
  hint: { color: 'rgba(255,255,255,0.6)', fontSize: 11, textAlign: 'center', marginTop: 4 },
  thumbs: { gap: space.sm, paddingHorizontal: space.lg, paddingVertical: space.sm },
  thumb: { width: 56, height: 56, borderRadius: radius.sm, borderWidth: 2, borderColor: 'transparent', backgroundColor: '#fff', overflow: 'hidden' },
  thumbOn: { borderColor: colors.brand },
  thumbImg: { width: '100%', height: '100%' },
});
