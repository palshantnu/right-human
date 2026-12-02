import { Ionicons } from '@react-native-vector-icons/ionicons/static';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius } from '../theme';

export function QtyStepper({ value, onInc, onDec, disabled }: { value: number; onInc: () => void; onDec: () => void; disabled?: boolean }) {
  return (
    <View style={styles.wrap} accessibilityRole="adjustable" accessibilityValue={{ now: value }} accessibilityLabel="Quantity">
      <Pressable onPress={onDec} disabled={disabled} hitSlop={6} style={styles.btn} accessibilityRole="button" accessibilityLabel={value <= 1 ? 'Remove item' : 'Decrease quantity'}>
        <Ionicons name={value <= 1 ? 'trash-outline' : 'remove'} size={16} color={colors.primary} />
      </Pressable>
      <Text style={styles.value}>{value}</Text>
      <Pressable onPress={onInc} disabled={disabled} hitSlop={6} style={styles.btn} accessibilityRole="button" accessibilityLabel="Increase quantity">
        <Ionicons name="add" size={16} color={colors.primary} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: colors.primary, borderRadius: radius.sm, height: 34 },
  btn: { width: 34, height: '100%', alignItems: 'center', justifyContent: 'center' },
  value: { minWidth: 24, textAlign: 'center', fontWeight: '800', color: colors.ink },
});
