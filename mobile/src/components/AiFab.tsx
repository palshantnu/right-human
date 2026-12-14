import { Ionicons } from '@react-native-vector-icons/ionicons/static';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { aiStatus } from '../lib/ai';
import { useT } from '../lib/i18n';
import { router } from '../navigation/router';
import { colors, shadow } from '../theme';

let enabled: boolean | null = null;

/** "Ask AI" button above the WhatsApp button; hidden when the AI is off on the server. */
/** product: open the chat about this product (the AI answers about it first) */
export function AiFab({ bottom = 86, product }: { bottom?: number; product?: { variant_id: number; name: string } }) {
  const t = useT();
  const [on, setOn] = useState(enabled === true);
  useEffect(() => {
    if (enabled !== null) return;
    aiStatus().then((s) => {
      enabled = Boolean(s?.enabled);
      setOn(enabled);
    });
  }, []);
  if (!on) return null;
  return (
    <Pressable onPress={() => router.push(product ? { pathname: '/ai', params: { variant_id: product.variant_id, product_name: product.name.slice(0, 80) } } : '/ai')} accessibilityRole="button" accessibilityLabel="Ask Right Human AI" style={[styles.fab, { bottom }]}>
      <Ionicons name="sparkles" size={18} color={colors.white} />
      <Text style={styles.text}>{t('Ask AI')}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fab: { position: 'absolute', right: 18, height: 44, borderRadius: 22, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.accent, ...shadow, elevation: 6 },
  text: { color: colors.white, fontWeight: '700', fontSize: 14 },
});
