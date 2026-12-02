import { Ionicons } from '@react-native-vector-icons/ionicons/static';
import { Pressable, StyleSheet } from 'react-native';
import { useWhatsApp } from '../hooks/useWhatsApp';
import { colors, shadow } from '../theme';

export function WhatsAppFab({ message, bottom = 20 }: { message?: string; bottom?: number }) {
  const wa = useWhatsApp();
  return (
    <Pressable onPress={() => wa.open(message)} accessibilityRole="button" accessibilityLabel="Chat on WhatsApp" style={[styles.fab, { bottom }]}>
      <Ionicons name="logo-whatsapp" size={28} color={colors.white} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fab: { position: 'absolute', right: 18, width: 56, height: 56, borderRadius: 28, backgroundColor: '#25D366', alignItems: 'center', justifyContent: 'center', ...shadow, elevation: 6 },
});
