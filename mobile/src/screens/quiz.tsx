/**
 * "Find your business": a short self-assessment (budget, space, interest, time, goal) that matches
 * products from the live catalog, then hands off to an expert on WhatsApp with the answers.
 */
import { Ionicons } from '@react-native-vector-icons/ionicons/static';
import { router } from '../navigation/router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ProductCard } from '../components/ProductCard';
import { TopBar } from '../components/TopBar';
import { Button, Card, H1, H2, Loading, Small } from '../components/ui';
import { interestKeywords, quiz, type QuizQuestion } from '../data/content';
import { useAsync } from '../hooks/useAsync';
import { useWhatsApp } from '../hooks/useWhatsApp';
import * as api from '../lib/api';
import type { Product } from '../lib/types';
import { useStore } from '../store/StoreProvider';
import { colors, radius, space } from '../theme';

type Answers = Partial<Record<QuizQuestion['id'], string>>;

function recommend(all: Product[], a: Answers): Product[] {
  const max = a.budget && a.budget !== 'any' ? Number(a.budget) : Infinity;
  const words = interestKeywords[a.interest ?? ''] ?? [];
  const matches = (p: Product) => {
    const name = `${p.name} ${p.variant_name ?? ''}`.toLowerCase();
    return words.some((w) => name.includes(w));
  };
  const affordable = (p: Product) => p.price <= max || (p.advance_amount > 0 && p.advance_amount <= max * 0.3);
  let list = all.filter((p) => matches(p) && affordable(p));
  if (list.length < 4) list = [...list, ...all.filter((p) => matches(p) && !list.includes(p))];
  if (list.length < 4) list = [...list, ...all.filter((p) => affordable(p) && !list.includes(p))];
  const seen = new Set<number>();
  return list
    .filter((p) => (seen.has(p.variant_id) ? false : (seen.add(p.variant_id), true)))
    .sort((x, y) => (max === Infinity ? y.price - x.price : x.price - y.price))
    .slice(0, 6);
}

export default function Quiz() {
  const { userId } = useStore();
  const wa = useWhatsApp();
  const [step, setStep] = useState(-1); // -1 intro, 0..n-1 questions, n result
  const [answers, setAnswers] = useState<Answers>({});
  const catalog = useAsync(() => api.getHome(userId).then((h) => h.allProducts), [userId]);
  const done = step >= quiz.length;
  const picks = useMemo(() => (done && catalog.data ? recommend(catalog.data, answers) : []), [done, catalog.data, answers]);

  const label = (id: QuizQuestion['id']) => quiz.find((q) => q.id === id)?.options.find((o) => o.id === answers[id])?.label;
  const summary = quiz.map((q) => `${q.title} ${label(q.id) ?? '-'}`).join('\n');

  if (step === -1) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.surface }}>
        <TopBar title="Find your business" search={false} />
        <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.lg }}>
          <View style={styles.hero}>
            <Ionicons name="compass" size={44} color={colors.white} />
            <H1 style={{ color: colors.white, marginTop: space.md }}>Which business fits you?</H1>
            <Small style={{ color: '#d1fae5', marginTop: 6 }}>Answer 5 quick questions about your budget, space and goals. We'll suggest machines from our catalog and an expert can help you plan.</Small>
            <Button title="Start the quiz" variant="light" icon="arrow-forward" size="lg" style={{ marginTop: space.xl, alignSelf: 'flex-start' }} onPress={() => setStep(0)} />
          </View>
          {[
            { icon: 'time-outline' as const, text: 'Takes about 1 minute' },
            { icon: 'sparkles-outline' as const, text: 'Matched to your budget and space' },
            { icon: 'chatbubbles-outline' as const, text: 'Free follow-up with an expert' },
          ].map((r) => (
            <Card key={r.text} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
              <Ionicons name={r.icon} size={22} color={colors.primary} />
              <Text style={{ fontWeight: '600', color: colors.ink }}>{r.text}</Text>
            </Card>
          ))}
        </ScrollView>
      </View>
    );
  }

  if (!done) {
    const q = quiz[step];
    return (
      <View style={{ flex: 1, backgroundColor: colors.surface }}>
        <TopBar title="Find your business" search={false} />
        <View style={styles.progressWrap}>
          <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${((step + 1) / quiz.length) * 100}%` }]} /></View>
          <Small style={{ color: colors.muted, marginTop: 6 }}>Question {step + 1} of {quiz.length}</Small>
        </View>
        <ScrollView contentContainerStyle={{ padding: space.lg, paddingTop: space.sm }}>
          <H2>{q.title}</H2>
          {q.subtitle ? <Small style={{ color: colors.muted, marginTop: 4 }}>{q.subtitle}</Small> : null}
          <View style={{ gap: space.sm, marginTop: space.lg }}>
            {q.options.map((o) => {
              const active = answers[q.id] === o.id;
              return (
                <Pressable
                  key={o.id}
                  onPress={() => {
                    setAnswers((a) => ({ ...a, [q.id]: o.id }));
                    setTimeout(() => setStep((s) => s + 1), 180);
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: active }}
                  style={[styles.option, active && styles.optionActive]}
                >
                  <View style={[styles.optionIcon, active && { backgroundColor: colors.primary }]}>
                    <Ionicons name={o.icon ?? 'ellipse-outline'} size={20} color={active ? colors.white : colors.primary} />
                  </View>
                  <Text style={styles.optionText}>{o.label}</Text>
                  <Ionicons name={active ? 'checkmark-circle' : 'chevron-forward'} size={20} color={active ? colors.primary : colors.muted} />
                </Pressable>
              );
            })}
          </View>
          <Button title="Back" variant="ghost" icon="arrow-back" style={{ alignSelf: 'flex-start', marginTop: space.lg }} onPress={() => setStep((s) => s - 1)} />
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <TopBar title="Your matches" search={false} />
      <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.lg, paddingBottom: 60 }}>
        <Card style={{ backgroundColor: colors.primarySoft, borderColor: colors.primaryLine }}>
          <Text style={{ fontWeight: '800', color: colors.primaryDark, fontSize: 16 }}>Based on your answers</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: space.sm }}>
            {quiz.map((q) => label(q.id)).filter(Boolean).map((l) => (
              <View key={l} style={styles.tag}><Text style={styles.tagText}>{l}</Text></View>
            ))}
          </View>
        </Card>

        {catalog.loading ? <Loading label="Finding machines for you…" /> : picks.length ? (
          <View style={{ gap: space.md }}>
            <H2>Recommended for you</H2>
            {Array.from({ length: Math.ceil(picks.length / 2) }).map((_, row) => (
              <View key={row} style={{ flexDirection: 'row', gap: space.md }}>
                {picks.slice(row * 2, row * 2 + 2).map((p) => <ProductCard key={p.variant_id} product={p} />)}
                {picks.slice(row * 2, row * 2 + 2).length === 1 ? <View style={{ flex: 1 }} /> : null}
              </View>
            ))}
          </View>
        ) : (
          <Card><Small>We couldn't find an exact match. Talk to an expert and we'll suggest the right business for you.</Small></Card>
        )}

        <Card style={{ gap: space.md }}>
          <Text style={{ fontWeight: '800', color: colors.ink, fontSize: 16 }}>Want a personal plan?</Text>
          <Small style={{ color: colors.muted }}>Send your answers to our business expert. We'll reply with the best machine, total investment and setup steps.</Small>
          <Button title="Send answers on WhatsApp" variant="whatsapp" icon="logo-whatsapp" onPress={() => wa.open(`Hi Right Human, I took the Find Your Business quiz:\n${summary}`)} />
          <Button title="More ways to talk to us" variant="outline" onPress={() => router.push('/consult')} />
        </Card>
        <Button title="Retake quiz" variant="ghost" icon="refresh" onPress={() => { setAnswers({}); setStep(0); }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: colors.primary, borderRadius: radius.xl, padding: space.xl },
  progressWrap: { paddingHorizontal: space.lg, paddingTop: space.lg },
  progressTrack: { height: 6, borderRadius: 3, backgroundColor: colors.surfaceStrong, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: colors.accent, borderRadius: 3 },
  option: { flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: colors.white, borderRadius: radius.lg, padding: space.md, borderWidth: 1.5, borderColor: colors.line },
  optionActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  optionIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  optionText: { flex: 1, fontSize: 15, fontWeight: '600', color: colors.ink },
  tag: { backgroundColor: colors.white, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4, borderWidth: 1, borderColor: colors.primaryLine },
  tagText: { fontSize: 12, fontWeight: '600', color: colors.primary },
});
