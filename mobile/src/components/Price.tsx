import { StyleSheet, Text, View } from 'react-native';
import { formatINR } from '../lib/format';
import { colors } from '../theme';

export function Price({ price, mrp, size = 'md' }: { price: number; mrp?: number; size?: 'sm' | 'md' | 'lg' }) {
  const off = mrp && mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
  const fs = size === 'lg' ? 26 : size === 'sm' ? 14 : 16;
  return (
    <View style={styles.row}>
      <Text style={[styles.price, { fontSize: fs }]}>{formatINR(price)}</Text>
      {off > 0 ? (
        <>
          <Text style={[styles.mrp, { fontSize: fs * 0.75 }]}>{formatINR(mrp!)}</Text>
          <Text style={[styles.off, { fontSize: fs * 0.75 }]}>{off}% off</Text>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: 6 },
  price: { fontWeight: '800', color: colors.ink },
  mrp: { color: colors.muted, textDecorationLine: 'line-through' },
  off: { color: colors.success, fontWeight: '700' },
});
