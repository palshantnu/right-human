import { Ionicons } from '@react-native-vector-icons/ionicons/static';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { AiPicks } from '../components/AiPicks';
import { ProductGrid } from '../components/ProductGrid';
import { Chip, Empty, Loading, Small } from '../components/ui';
import { aiSearch, type AiSearchResult } from '../lib/ai';
import { authStorage } from '../lib/auth-storage';
import { useT } from '../lib/i18n';
import { router } from '../navigation/router';
import * as api from '../lib/api';
import type { Product } from '../lib/types';
import { useStore } from '../store/StoreProvider';
import { colors, radius, space } from '../theme';

const SUGGESTIONS = ['Water bottle', 'Ice candy', 'Packing machine', 'RO plant', 'Business guide'];

/** productSearch/{text}/{user_id} — same call as the old app's search bar */
export default function Search() {
  const { userId } = useStore();
  const tr = useT();
  const [text, setText] = useState('');
  const [results, setResults] = useState<Product[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [picks, setPicks] = useState<{ q: string; data: AiSearchResult } | null>(null);

  // AI picks: when the visitor presses Search (not on every letter, to keep the cost down)
  async function askAi() {
    const q = text.trim();
    if (q.length < 3 || picks?.q === q) return;
    const data = await aiSearch(q, await authStorage.visitorId());
    if (data) setPicks({ q, data });
  }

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
            onSubmitEditing={() => {
              askAi().catch(() => undefined);
            }}
            accessibilityLabel="Search products"
            style={styles.input}
          />
          {text ? <Ionicons name="close-circle" size={18} color={colors.muted} onPress={() => setText('')} accessibilityLabel="Clear search" /> : null}
        </View>
        {text.trim().length >= 3 ? (
          <View style={{ marginTop: space.sm, flexDirection: 'row' }}>
            <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/ai', params: { feature: 'product_finder', q: text.trim() } })} style={styles.ask}>
              <Ionicons name="sparkles" size={15} color={colors.white} />
              <Text numberOfLines={1} style={styles.askText}>
                {tr('Ask AI')}: {text.trim().slice(0, 40)}
              </Text>
            </Pressable>
          </View>
        ) : null}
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
        <ProductGrid products={results} header={picks && picks.q === text.trim() ? <AiPicks data={picks.data} q={picks.q} /> : undefined} empty={<Empty icon="search" title={error ?? `No results for "${text.trim()}"`} text="Try another word, or ask us on WhatsApp." />} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { backgroundColor: colors.white, padding: space.lg, paddingTop: space.sm, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  field: { height: 46, borderRadius: radius.md, borderWidth: 1, borderColor: colors.primary, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 8 },
  input: { flex: 1, fontSize: 15, color: colors.ink },
  ask: { flexDirection: 'row', alignItems: 'center', gap: 6, maxWidth: '100%', backgroundColor: colors.accent, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 7 },
  askText: { color: colors.white, fontSize: 13, fontWeight: '700', flexShrink: 1 },
});
