import { Ionicons } from '@react-native-vector-icons/ionicons/static';
import { useEffect, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { ProductGrid } from '../components/ProductGrid';
import { Chip, Empty, Loading, Small } from '../components/ui';
import * as api from '../lib/api';
import type { Product } from '../lib/types';
import { useStore } from '../store/StoreProvider';
import { colors, radius, space } from '../theme';

const SUGGESTIONS = ['Water bottle', 'Ice candy', 'Packing machine', 'RO plant', 'Business guide'];

/** productSearch/{text}/{user_id} — same call as the old app's search bar */
export default function Search() {
  const { userId } = useStore();
  const [text, setText] = useState('');
  const [results, setResults] = useState<Product[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const t = text.trim();
    if (t.length < 2) {
      setResults(null);
      return;
    }
    let live = true;
    setLoading(true);
    const timer = setTimeout(() => {
      api.searchProducts(t, userId)
        .then((r) => live && (setResults(r), setError(null)))
        .catch((e) => live && setError(e.message))
        .finally(() => live && setLoading(false));
    }, 350);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [text, userId]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={styles.bar}>
        <View style={styles.field}>
          <Ionicons name="search" size={18} color={colors.muted} />
          <TextInput
            autoFocus
            value={text}
            onChangeText={setText}
            placeholder="Search machines, kits, guides…"
            placeholderTextColor={colors.muted}
            returnKeyType="search"
            accessibilityLabel="Search products"
            style={styles.input}
          />
          {text ? <Ionicons name="close-circle" size={18} color={colors.muted} onPress={() => setText('')} accessibilityLabel="Clear search" /> : null}
        </View>
      </View>
      {results === null ? (
        <View style={{ padding: space.lg }}>
          <Small style={{ color: colors.muted, marginBottom: space.md }}>Popular searches</Small>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {SUGGESTIONS.map((s) => <Chip key={s} label={s} icon="trending-up" onPress={() => setText(s)} />)}
          </View>
          {loading ? <Loading /> : null}
        </View>
      ) : loading && !results.length ? <Loading label="Searching…" /> : (
        <ProductGrid products={results} empty={<Empty icon="search" title={error ?? `No results for "${text.trim()}"`} text="Try another word, or ask us on WhatsApp." />} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { backgroundColor: colors.white, padding: space.lg, paddingTop: space.sm, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  field: { height: 46, borderRadius: radius.md, borderWidth: 1, borderColor: colors.primary, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 8 },
  input: { flex: 1, fontSize: 15, color: colors.ink },
});
