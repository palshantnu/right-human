import { Ionicons } from '@expo/vector-icons';
import { Image, type ImageContentFit } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors } from '../theme';

/** Remote image with a soft placeholder when the URL is missing or fails. */
export function AppImage({ uri, style, fit = 'contain', label }: { uri: string | null; style?: StyleProp<ViewStyle>; fit?: ImageContentFit; label?: string }) {
  const [failed, setFailed] = useState(false);
  if (!uri || failed) {
    return (
      <View style={[styles.placeholder, style]} accessibilityLabel={label}>
        <Ionicons name="image-outline" size={28} color={colors.primaryLine} />
      </View>
    );
  }
  return (
    <Image
      source={{ uri }}
      style={[{ backgroundColor: colors.surface }, style as object]}
      contentFit={fit}
      transition={150}
      cachePolicy="memory-disk"
      accessibilityLabel={label}
      onError={() => setFailed(true)}
    />
  );
}

const styles = StyleSheet.create({
  placeholder: { backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
});
