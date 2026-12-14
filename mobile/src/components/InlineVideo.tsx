/** A product video that plays inside the app: YouTube in an embed, an uploaded file in react-native-video. Tap the poster to start. */
import { Ionicons } from '@react-native-vector-icons/ionicons/static';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Video from 'react-native-video';
import { WebView } from 'react-native-webview';
import { videoUrl, youtubeId, youtubeThumb } from '../lib/assets';
import { config } from '../lib/config';
import { colors } from '../theme';
import { AppImage } from './AppImage';

function youtubeHtml(id: string) {
  const src = `https://www.youtube.com/embed/${id}?autoplay=1&playsinline=1&controls=1&rel=0&modestbranding=1`;
  return `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;height:100%;background:#000}iframe{position:absolute;inset:0;width:100%;height:100%;border:0}</style></head><body><iframe src="${src}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></body></html>`;
}

export function InlineVideo({ video, poster, label, style }: { video: string | null | undefined; poster?: string | null; label?: string; style?: StyleProp<ViewStyle> }) {
  const [playing, setPlaying] = useState(false);
  const ytId = youtubeId(video);
  const fileUrl = ytId ? null : videoUrl(video);
  const thumb = youtubeThumb(video) ?? poster ?? null;
  if (!ytId && !fileUrl) return null;

  return (
    <View style={[styles.box, style]}>
      {playing && ytId ? (
        <WebView
          source={{ html: youtubeHtml(ytId), baseUrl: config.siteUrl }}
          style={StyleSheet.absoluteFill}
          allowsInlineMediaPlayback
          allowsFullscreenVideo
          mediaPlaybackRequiresUserAction={false}
          javaScriptEnabled
          scrollEnabled={false}
        />
      ) : playing && fileUrl ? (
        <Video source={{ uri: fileUrl }} style={StyleSheet.absoluteFill} resizeMode="contain" controls paused={false} playInBackground={false} poster={thumb ?? undefined} />
      ) : (
        <Pressable onPress={() => setPlaying(true)} style={StyleSheet.absoluteFill} accessibilityRole="button" accessibilityLabel="Play product video">
          {thumb ? <AppImage uri={thumb} style={StyleSheet.absoluteFill} fit="cover" /> : null}
          <View style={styles.overlay}>
            <Ionicons name="play-circle" size={56} color={colors.white} />
            {label ? <Text style={styles.label}>{label}</Text> : null}
          </View>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { height: 200, borderRadius: 12, overflow: 'hidden', backgroundColor: '#000' },
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.35)' },
  label: { color: colors.white, fontWeight: '800', marginTop: 4 },
});
