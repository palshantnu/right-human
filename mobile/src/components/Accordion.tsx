import { Ionicons } from '@react-native-vector-icons/ionicons/static';
import { useState } from 'react';
import { LayoutAnimation, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, space } from '../theme';

export function Accordion({ items }: { items: { q: string; a: string }[] }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <View>
      {items.map((it, i) => {
        const isOpen = open === i;
        return (
          <View key={`${i}-${it.q}`} style={styles.item}>
            <Pressable
              onPress={() => {
                LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                setOpen(isOpen ? null : i);
              }}
              accessibilityRole="button"
              accessibilityState={{ expanded: isOpen }}
              style={styles.q}
            >
              <Text style={styles.qText}>{it.q}</Text>
              <Ionicons name={isOpen ? 'remove' : 'add'} size={20} color={colors.primary} />
            </Pressable>
            {isOpen ? <Text style={styles.a}>{it.a}</Text> : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  item: { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  q: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, gap: space.md },
  qText: { flex: 1, fontSize: 15, fontWeight: '600', color: colors.ink },
  a: { fontSize: 14, lineHeight: 21, color: colors.text, paddingBottom: 14 },
});
