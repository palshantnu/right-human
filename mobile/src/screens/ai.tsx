/**
 * Right Human AI: Business Consultant, Product Finder and Order Assistant (answers come from the
 * product list, approved help articles and the customer's own orders via our API). The Order
 * Assistant needs the login token the app gets from this version on; older logins are asked to log in again.
 */
import { Ionicons } from '@react-native-vector-icons/ionicons/static';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useKeyboardPadding } from '../hooks/useKeyboardPadding';
import { AppImage } from '../components/AppImage';
import { Button, Chip, Small } from '../components/ui';
import { useWhatsApp } from '../hooks/useWhatsApp';
import { aiFeedback, aiStatus, streamChat, type AiCard, type AiFeature, type AiStatus } from '../lib/ai';
import { productImage } from '../lib/assets';
import { authStorage } from '../lib/auth-storage';
import { formatINR } from '../lib/format';
import { useI18n, useT } from '../lib/i18n';
import { useStore } from '../store/StoreProvider';
import { router, useParams } from '../navigation/router';
import { colors, radius, shadow, space } from '../theme';

type Msg = { key: string; role: 'user' | 'assistant'; text: string; cards?: AiCard[]; id?: number; rating?: 1 | -1; error?: boolean; login?: boolean };

const PRODUCT_EXAMPLES = ['Is machine ka price kitna hai?', 'Iski specifications batao', 'Is machine se kitna kama sakte hain?'];

const FEATURES: { id: AiFeature; label: string; hello: string; examples: string[] }[] = [
  {
    id: 'consultant',
    label: 'Business idea',
    hello: 'Tell me your budget and where you live. I will suggest a business you can start with our machines, with an estimated cost.',
    examples: ['I have ₹50,000. Which business can I start?', 'Ice candy business kaise shuru karein?'],
  },
  {
    id: 'product_finder',
    label: 'Find a product',
    hello: 'What do you need? I will find the right machine or kit with real prices.',
    examples: ['Pouch filling machine under ₹20,000', 'Packaged drinking water plant'],
  },
  {
    id: 'order',
    label: 'My orders',
    hello: 'Ask about your orders: status, payment or tracking.',
    examples: ['Where is my last order?', 'Is my payment done?'],
  },
];
const TOOL_TEXT: Record<string, string> = {
  search_products: 'Searching products…',
  get_product: 'Checking product details…',
  list_categories: 'Looking at categories…',
  search_knowledge: 'Checking our help articles…',
  get_my_orders: 'Checking your orders…',
  get_order: 'Checking your order…',
};

/** **bold** and [text](url) inside one line; product links open the product screen. */
function Inline({ text, style }: { text: string; style?: object }) {
  const parts: React.ReactNode[] = [];
  const re = /\*\*([^*]+)\*\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    if (m[1]) parts.push(<Text key={i} style={{ fontWeight: '700' }}>{m[1]}</Text>);
    else {
      const url = m[3];
      const product = /\/product\/show\/(\d+)/.exec(url)?.[1];
      parts.push(
        <Text key={i} style={styles.link} onPress={() => (product ? router.push(`/product/${product}`) : Linking.openURL(url))}>
          {m[2]}
        </Text>,
      );
    }
    last = re.lastIndex;
    i += 1;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <Text style={style}>{parts}</Text>;
}

function Answer({ text }: { text: string }) {
  return (
    <View style={{ gap: 4 }}>
      {text.split('\n').filter((l) => l.trim()).map((line, i) => {
        const bullet = /^\s*(?:[-*•]|\d+[.)])\s+(.*)$/.exec(line);
        const heading = /^#{1,4}\s+(.*)$/.exec(line);
        if (bullet) {
          return (
            <View key={i} style={{ flexDirection: 'row', gap: 6 }}>
              <Text style={styles.msgText}>•</Text>
              <Inline text={bullet[1]} style={[styles.msgText, { flex: 1 }]} />
            </View>
          );
        }
        return <Inline key={i} text={heading ? heading[1] : line} style={[styles.msgText, heading && { fontWeight: '700' }]} />;
      })}
    </View>
  );
}

export default function AiScreen() {
  const params = useParams<{ feature?: string; q?: string; variant_id?: string; product_name?: string }>();
  const { user } = useStore();
  const token = user?.token ?? null;
  const t = useT();
  const { lang } = useI18n();
  const wa = useWhatsApp();
  const insets = useSafeAreaInsets();
  const kb = useKeyboardPadding();
  const [status, setStatus] = useState<AiStatus | null | undefined>(undefined);
  const [feature, setFeature] = useState<AiFeature>(params.feature === 'product_finder' || params.feature === 'order' ? params.feature : 'consultant');
  const [threads, setThreads] = useState<Record<string, Msg[]>>({});
  const [convs, setConvs] = useState<Record<string, string>>({});
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [working, setWorking] = useState<string | null>(null);
  const cancel = useRef<(() => void) | null>(null);
  const list = useRef<FlatList<Msg>>(null);
  const sentInitial = useRef(false);
  const messages = threads[feature] ?? [];
  // opened from a product page: the AI answers about that product first (the customer can remove it)
  const [pageOn, setPageOn] = useState(Boolean(params.variant_id));
  const productCtx = pageOn && params.variant_id && feature !== 'order' ? { variant_id: Number(params.variant_id), name: params.product_name || t('This product') } : null;
  const current = FEATURES.find((f) => f.id === feature)!;

  useEffect(() => {
    aiStatus().then(setStatus);
    return () => cancel.current?.();
  }, []);

  // keep the latest message in view when the keyboard opens
  useEffect(() => {
    if (kb.open) setTimeout(() => list.current?.scrollToEnd({ animated: true }), 50);
  }, [kb.open, kb.padding]);

  async function send(text: string, f: AiFeature = feature) {
    const q = text.trim();
    if (!q || busy) return;
    setInput('');
    const botKey = `a${Date.now()}`;
    setThreads((th) => ({ ...th, [f]: [...(th[f] ?? []), { key: `u${Date.now()}`, role: 'user', text: q }, { key: botKey, role: 'assistant', text: '' }] }));
    const patch = (fn: (m: Msg) => Msg) => setThreads((th) => ({ ...th, [f]: (th[f] ?? []).map((m) => (m.key === botKey ? fn(m) : m)) }));
    setBusy(true);
    setWorking(t('Thinking…'));
    const visitor_id = await authStorage.visitorId();
    cancel.current = streamChat(
      { feature: f, message: q, conversation_id: convs[f] ?? null, lang, visitor_id, context: productCtx && f !== 'order' ? { variant_id: productCtx.variant_id } : null },
      {
        onMeta: (d) => setConvs((c) => ({ ...c, [f]: d.conversation_id })),
        onStatus: (d) => setWorking(t(TOOL_TEXT[d.tool] ?? 'Working…')),
        onDelta: (txt) => {
          setWorking(null);
          patch((m) => ({ ...m, text: m.text + txt }));
        },
        onCards: (items) => patch((m) => ({ ...m, cards: items })),
        onDone: (d) => patch((m) => ({ ...m, id: d.message_id })),
        onError: (e) => patch((m) => ({ ...m, text: m.text ? `${m.text}\n\n${e.message}` : e.message, error: true, login: e.code === 'login_required' })),
      },
      () => {
        setBusy(false);
        setWorking(null);
      },
      token,
    );
  }

  // opened with a question (e.g. from Search: "Ask AI")
  useEffect(() => {
    if (status?.enabled && params.q && !sentInitial.current) {
      sentInitial.current = true;
      send(params.q, feature).catch(() => undefined);
    }
  }, [status]); // eslint-disable-line react-hooks/exhaustive-deps

  async function rate(m: Msg, r: 1 | -1) {
    const conv = convs[feature];
    if (!m.id || !conv) return;
    setThreads((th) => ({ ...th, [feature]: (th[feature] ?? []).map((x) => (x.key === m.key ? { ...x, rating: r } : x)) }));
    aiFeedback(conv, m.id, r, await authStorage.visitorId(), token).catch(() => undefined);
  }

  if (status === undefined) return <View style={styles.center}><ActivityIndicator color={colors.primary} /></View>;
  if (!status?.enabled) {
    return (
      <View style={[styles.center, { padding: space.xl, gap: space.md }]}>
        <Ionicons name="sparkles-outline" size={40} color={colors.muted} />
        <Text style={styles.title}>{t('The AI assistant is not available right now.')}</Text>
        <Button title="Talk to a person" icon="logo-whatsapp" onPress={() => wa.open('Hi Right Human, I need help')} />
      </View>
    );
  }

  return (
    <View ref={kb.ref} style={{ flex: 1, backgroundColor: colors.surface, paddingBottom: kb.padding }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chips} contentContainerStyle={{ gap: space.sm, paddingHorizontal: space.md, paddingVertical: space.sm }}>
        {FEATURES.filter((f) => status.features[f.id]).map((f) => (
          <Chip key={f.id} label={f.label} active={feature === f.id} onPress={() => setFeature(f.id)} />
        ))}
      </ScrollView>

      <FlatList
        ref={list}
        data={messages}
        keyExtractor={(m) => m.key}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => list.current?.scrollToEnd({ animated: true })}
        contentContainerStyle={{ padding: space.md, gap: space.md }}
        ListHeaderComponent={
          <View style={{ gap: space.md }}>
            <View style={[styles.bubble, styles.bot, { gap: space.sm }]}>
              <Text style={styles.msgText}>{t(current.hello)}</Text>
              {feature === 'order' && !token ? (
                <>
                  <Small style={{ color: colors.muted }}>{user ? 'Please log in once more so I can see your orders.' : 'Log in to see your orders.'}</Small>
                  <Button title={user ? 'Log in again' : 'Log in'} size="sm" onPress={() => router.push({ pathname: '/login', params: { redirect: '/ai?feature=order' } })} style={{ alignSelf: 'flex-start' }} />
                  <Button title="Open My orders" size="sm" variant="outline" onPress={() => router.push('/orders')} style={{ alignSelf: 'flex-start' }} />
                </>
              ) : null}
            </View>
            {messages.length === 0 && (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
                {(productCtx ? PRODUCT_EXAMPLES : current.examples).map((ex) => (
                  <Pressable key={ex} onPress={() => send(ex)} style={styles.example}>
                    <Text style={styles.exampleText}>{ex}</Text>
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        }
        renderItem={({ item: m }) =>
          m.role === 'user' ? (
            <View style={[styles.bubble, styles.user]}>
              <Text style={[styles.msgText, { color: colors.white }]}>{m.text}</Text>
            </View>
          ) : (
            <View style={{ gap: space.sm }}>
              {m.text ? (
                <View style={[styles.bubble, styles.bot, m.error && styles.err]}>
                  <Answer text={m.text} />
                  {m.login ? <Button title="Log in" size="sm" onPress={() => router.push({ pathname: '/login', params: { redirect: '/ai?feature=order' } })} style={{ alignSelf: 'flex-start', marginTop: space.sm }} /> : null}
                </View>
              ) : null}
              {m.cards?.length ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
                  {m.cards.map((c) => (
                    <Pressable key={c.variant_id} onPress={() => router.push(`/product/${c.variant_id}`)} style={styles.card}>
                      <AppImage uri={productImage(c.image)} style={styles.cardImg} />
                      <Text numberOfLines={2} style={styles.cardName}>{c.name}</Text>
                      <Text style={styles.cardPrice}>{formatINR(c.price)}</Text>
                      {c.stock === 'out_of_stock' ? <Text style={styles.oos}>{t('Out of stock')}</Text> : null}
                    </Pressable>
                  ))}
                </ScrollView>
              ) : null}
              {m.id && !m.error ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                  <Small style={{ color: colors.muted }}>Was this helpful?</Small>
                  <Pressable accessibilityLabel="Helpful" onPress={() => rate(m, 1)} style={[styles.thumb, m.rating === 1 && { backgroundColor: '#dcfce7' }]}>
                    <Text>👍</Text>
                  </Pressable>
                  <Pressable accessibilityLabel="Not helpful" onPress={() => rate(m, -1)} style={[styles.thumb, m.rating === -1 && { backgroundColor: colors.dangerSoft }]}>
                    <Text>👎</Text>
                  </Pressable>
                </View>
              ) : null}
            </View>
          )
        }
        ListFooterComponent={working ? <Small style={{ color: colors.muted, marginTop: space.sm }}>{working}</Small> : undefined}
      />

      <View style={[styles.composer, { paddingBottom: kb.open ? space.sm : Math.max(insets.bottom, space.sm) }]}>
        {productCtx ? (
          <View style={styles.ctx}>
            <Ionicons name="cube-outline" size={14} color={colors.primaryDark} />
            <Text style={styles.ctxText} numberOfLines={1}>
              {t('Asking about')}: <Text style={{ fontWeight: '800' }}>{productCtx.name}</Text>
            </Text>
            <Pressable onPress={() => setPageOn(false)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Remove this product from the question">
              <Ionicons name="close" size={16} color={colors.primaryDark} />
            </Pressable>
          </View>
        ) : null}
        <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-end' }}>
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder={t('Type your question…')}
            placeholderTextColor={colors.muted}
            multiline
            maxLength={2000}
            style={styles.input}
          />
          <Pressable accessibilityRole="button" accessibilityLabel="Send" disabled={busy || !input.trim()} onPress={() => send(input)} style={[styles.send, (busy || !input.trim()) && { opacity: 0.5 }]}>
            {busy ? <ActivityIndicator color={colors.white} /> : <Ionicons name="send" size={18} color={colors.white} />}
          </Pressable>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.sm }}>
          <Text style={styles.notice}>{status.notice}</Text>
          <Pressable onPress={() => wa.open('Hi Right Human, I need help')} style={styles.person}>
            <Ionicons name="logo-whatsapp" size={14} color={colors.white} />
            <Text style={styles.personText}>{t('Talk to a person')}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  ctx: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.primarySoft, borderWidth: 1, borderColor: colors.primaryLine, borderRadius: radius.sm, paddingHorizontal: 10, paddingVertical: 6, marginBottom: space.sm },
  ctxText: { flex: 1, fontSize: 12, color: colors.primaryDark },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface },
  title: { fontSize: 16, fontWeight: '700', color: colors.ink, textAlign: 'center' },
  chips: { flexGrow: 0, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.line },
  bubble: { maxWidth: '92%', borderRadius: radius.lg, padding: space.md },
  bot: { alignSelf: 'flex-start', backgroundColor: colors.white, borderTopLeftRadius: 4, ...shadow },
  user: { alignSelf: 'flex-end', backgroundColor: colors.primary, borderTopRightRadius: 4 },
  err: { backgroundColor: '#fffbeb', borderWidth: 1, borderColor: '#fde68a' },
  msgText: { fontSize: 14, lineHeight: 21, color: colors.text },
  link: { color: colors.primary, fontWeight: '700', textDecorationLine: 'underline' },
  example: { borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 8 },
  exampleText: { fontSize: 13, color: colors.text },
  card: { width: 150, backgroundColor: colors.white, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, padding: space.sm, gap: 2 },
  cardImg: { width: '100%', aspectRatio: 1, borderRadius: radius.sm, backgroundColor: colors.surface },
  cardName: { fontSize: 12, fontWeight: '600', color: colors.ink },
  cardPrice: { fontSize: 14, fontWeight: '800', color: colors.ink },
  oos: { fontSize: 11, fontWeight: '700', color: colors.danger },
  thumb: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: radius.sm },
  composer: { borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: colors.white, paddingHorizontal: space.md, paddingTop: space.sm },
  input: { flex: 1, minHeight: 44, maxHeight: 120, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, color: colors.ink },
  send: { width: 44, height: 44, borderRadius: radius.md, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  notice: { flex: 1, fontSize: 10, lineHeight: 13, color: colors.muted },
  person: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.whatsapp, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 6 },
  personText: { color: colors.white, fontSize: 12, fontWeight: '700' },
});
