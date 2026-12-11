import { Ionicons } from '@react-native-vector-icons/ionicons/static';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { AiSearchResult } from '../lib/ai';
import { productImage } from '../lib/assets';
import { formatINR } from '../lib/format';
import { useT } from '../lib/i18n';
import { router } from '../navigation/router';
import { colors, radius, space } from '../theme';
import { AppImage } from './AppImage';

/** Search results: products the AI picked from the search words + budget. */
export function AiPicks({ data, q }: { data: AiSearchResult; q: string }) {
  const t = useT();
  if (!data.ai || !data.items.length) return null;
  const budget = data.max_price ? ` ${t('under')} ${formatINR(data.max_price)}` : '';
  return (
    <View style={styles.box}>
      <View style={styles.head}>
        <View style={styles.icon}>
          <Ionicons name="sparkles" size={16} color={colors.white} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>
            {t('AI picks')}
            {budget}
          </Text>
          {data.reply ? <Text style={styles.reply}>{data.reply}</Text> : null}
        </View>
        <Pressable onPress={() => router.push({ pathname: '/ai', params: { feature: 'product_finder', q } })} style={styles.ask} accessibilityRole="button">
          <Text style={styles.askText}>{t('Ask AI')}</Text>
        </Pressable>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
        {data.items.slice(0, 8).map((c) => (
          <Pressable key={c.variant_id} onPress={() => router.push(`/product/${c.variant_id}`)} style={styles.card}>
            <AppImage uri={productImage(c.image)} style={styles.img} />
            <Text numberOfLines={2} style={styles.name}>
              {c.name}
            </Text>
            <Text style={styles.price}>{formatINR(c.price)}</Text>
            {c.stock === 'out_of_stock' ? <Text style={styles.oos}>{t('Out of stock')}</Text> : null}
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { margin: space.md, marginBottom: 0, padding: space.md, gap: space.md, backgroundColor: colors.white, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  icon: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 15, fontWeight: '800', color: colors.ink },
  reply: { fontSize: 12, color: colors.muted },
  ask: { borderWidth: 1, borderColor: colors.accent, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 5 },
  askText: { fontSize: 12, fontWeight: '700', color: colors.accent },
  card: { width: 130, gap: 2 },
  img: { width: 130, height: 130, borderRadius: radius.md, backgroundColor: colors.surface },
  name: { fontSize: 12, fontWeight: '600', color: colors.ink },
  price: { fontSize: 14, fontWeight: '800', color: colors.ink },
  oos: { fontSize: 11, fontWeight: '700', color: colors.danger },
});
