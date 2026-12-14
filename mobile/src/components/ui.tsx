/** Small UI kit for the app: text, buttons, cards, fields, states. */
import { Ionicons } from '@react-native-vector-icons/ionicons/static';
import type { ComponentProps, ReactNode } from 'react';
import {
  ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View,
  type PressableProps, type StyleProp, type TextInputProps, type TextStyle, type ViewStyle,
} from 'react-native';
import { useT, useTx } from '../lib/i18n';
import { colors, radius, shadow, space, type } from '../theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

// Text components translate plain string children into the chosen language (lib/i18n).
export const H1 = ({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) => <Text style={[type.h1, style]} accessibilityRole="header">{useTx()(children)}</Text>;
export const H2 = ({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) => <Text style={[type.h2, style]} accessibilityRole="header">{useTx()(children)}</Text>;
export const H3 = ({ children, style, lines }: { children: ReactNode; style?: StyleProp<TextStyle>; lines?: number }) => <Text style={[type.h3, style]} numberOfLines={lines}>{useTx()(children)}</Text>;
export const P = ({ children, style, lines }: { children: ReactNode; style?: StyleProp<TextStyle>; lines?: number }) => <Text style={[type.body, style]} numberOfLines={lines}>{useTx()(children)}</Text>;
export const Small = ({ children, style, lines }: { children: ReactNode; style?: StyleProp<TextStyle>; lines?: number }) => <Text style={[type.small, style]} numberOfLines={lines}>{useTx()(children)}</Text>;
export const Caption = ({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) => <Text style={[type.caption, style]}>{useTx()(children)}</Text>;
/** Plain <Text> that translates a string child. */
export const T = ({ children, ...props }: ComponentProps<typeof Text>) => <Text {...props}>{useTx()(children)}</Text>;

type ButtonVariant = 'primary' | 'accent' | 'outline' | 'ghost' | 'whatsapp' | 'light';
const buttonColors: Record<ButtonVariant, { bg: string; fg: string; border?: string }> = {
  primary: { bg: colors.primary, fg: colors.white },
  accent: { bg: colors.accent, fg: colors.white },
  outline: { bg: colors.white, fg: colors.primary, border: colors.primary },
  ghost: { bg: 'transparent', fg: colors.primary },
  whatsapp: { bg: colors.whatsapp, fg: colors.white },
  light: { bg: colors.white, fg: colors.ink },
};

export function Button({
  title, onPress, variant = 'primary', icon, loading, disabled, size = 'md', style, full,
}: {
  title: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
  style?: StyleProp<ViewStyle>;
  full?: boolean;
}) {
  const t = useT();
  const c = buttonColors[variant];
  const h = size === 'sm' ? 36 : size === 'lg' ? 52 : 44;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.btn,
        { height: h, backgroundColor: c.bg, borderColor: c.border ?? c.bg, opacity: disabled ? 0.5 : pressed ? 0.85 : 1, paddingHorizontal: size === 'sm' ? 12 : 18 },
        full && { alignSelf: 'stretch' },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={c.fg} /> : (
        <>
          {icon ? <Ionicons name={icon} size={size === 'sm' ? 16 : 18} color={c.fg} /> : null}
          <Text style={[styles.btnText, { color: c.fg, fontSize: size === 'sm' ? 13 : 15 }]}>{t(title)}</Text>
        </>
      )}
    </Pressable>
  );
}

export function IconButton({ icon, onPress, label, color = colors.ink, badge, style }: { icon: IconName; onPress: () => void; label: string; color?: string; badge?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={8} style={({ pressed }) => [styles.iconBtn, { opacity: pressed ? 0.6 : 1 }, style]}>
      <Ionicons name={icon} size={24} color={color} />
      {badge ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge > 99 ? '99+' : badge}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

export function Card({ children, style, onPress, ...rest }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void } & Omit<PressableProps, 'style' | 'children'>) {
  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [styles.card, { opacity: pressed ? 0.92 : 1 }, style]} {...rest}>
        {children}
      </Pressable>
    );
  }
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Chip({ label, active, onPress, icon }: { label: string; active?: boolean; onPress?: () => void; icon?: IconName }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={[styles.chip, active && { backgroundColor: colors.primary, borderColor: colors.primary }]}
    >
      {icon ? <Ionicons name={icon} size={15} color={active ? colors.white : colors.primary} /> : null}
      <Text style={[styles.chipText, active && { color: colors.white }]}>{useT()(label)}</Text>
    </Pressable>
  );
}

export function Badge({ label, tone = 'accent' }: { label: string; tone?: 'accent' | 'primary' | 'danger' | 'muted' }) {
  const bg = { accent: colors.accent, primary: colors.primary, danger: colors.danger, muted: colors.muted }[tone];
  return (
    <View style={[styles.tag, { backgroundColor: bg }]}>
      <Text style={styles.tagText}>{useT()(label)}</Text>
    </View>
  );
}

export function SectionHeader({ title, subtitle, action, onAction, light }: { title: string; subtitle?: string; action?: string; onAction?: () => void; light?: boolean }) {
  const t = useT();
  return (
    <View style={styles.sectionHeader}>
      <View style={{ flex: 1 }}>
        <Text style={[styles.sectionTitle, light && { color: colors.white }]} accessibilityRole="header">{t(title)}</Text>
        {subtitle ? <Small style={{ color: light ? 'rgba(255,255,255,0.85)' : colors.muted, marginTop: 2 }}>{subtitle}</Small> : null}
      </View>
      {action && onAction ? (
        <Pressable onPress={onAction} accessibilityRole="link" accessibilityLabel={`${t(action)}: ${t(title)}`} hitSlop={8} style={[styles.sectionAction, light && { backgroundColor: colors.white }]}>
          <Ionicons name="chevron-forward" size={18} color={light ? colors.primary : colors.white} />
        </Pressable>
      ) : null}
    </View>
  );
}

/** White full-width block; screens stack these on the grey background (marketplace look). */
export function Block({ children, style, flush }: { children: ReactNode; style?: StyleProp<ViewStyle>; flush?: boolean }) {
  return <View style={[styles.block, flush && { paddingVertical: 0 }, style]}>{children}</View>;
}

/** Small coloured pill: "45% off", "Bestseller", "In stock" */
export function Pill({ label, tone = 'success', icon }: { label: string; tone?: 'success' | 'primary' | 'info' | 'muted' | 'dark'; icon?: IconName }) {
  const t = useT();
  const c = {
    success: { bg: colors.successSoft, fg: colors.success },
    primary: { bg: colors.primarySoft, fg: colors.primary },
    info: { bg: colors.infoSoft, fg: colors.info },
    muted: { bg: colors.surface, fg: colors.muted },
    dark: { bg: colors.accent, fg: colors.white },
  }[tone];
  return (
    <View style={[styles.pill, { backgroundColor: c.bg }]}>
      {icon ? <Ionicons name={icon} size={12} color={c.fg} /> : null}
      <Text style={[styles.pillText, { color: c.fg }]} numberOfLines={1}>{t(label)}</Text>
    </View>
  );
}

export function Field({ label, error, style, ...props }: TextInputProps & { label: string; error?: string | null }) {
  const t = useT();
  return (
    <View style={[{ marginBottom: space.md }, style as StyleProp<ViewStyle>]}>
      <Text style={styles.label}>{t(label)}</Text>
      <TextInput
        placeholderTextColor={colors.muted}
        accessibilityLabel={label}
        style={[styles.input, error ? { borderColor: colors.danger } : null, props.multiline ? { height: 100, textAlignVertical: 'top', paddingTop: 10 } : null]}
        {...props}
      />
      {error ? <Text style={styles.error}>{t(error)}</Text> : null}
    </View>
  );
}

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return (
    <View style={styles.center}>
      <ActivityIndicator color={colors.primary} size="large" />
      <Small style={{ marginTop: 10, color: colors.muted }}>{label}</Small>
    </View>
  );
}

export function Empty({ icon = 'cube-outline', title, text, action, onAction }: { icon?: IconName; title: string; text?: string; action?: string; onAction?: () => void }) {
  return (
    <View style={styles.center}>
      <View style={styles.emptyIcon}>
        <Ionicons name={icon} size={36} color={colors.primary} />
      </View>
      <H3 style={{ textAlign: 'center', marginTop: space.md }}>{title}</H3>
      {text ? <Small style={{ textAlign: 'center', color: colors.muted, marginTop: 6, maxWidth: 280 }}>{text}</Small> : null}
      {action && onAction ? <Button title={action} onPress={onAction} style={{ marginTop: space.lg }} /> : null}
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return <Empty icon="cloud-offline-outline" title="Couldn't load this" text={message} action={onRetry ? 'Try again' : undefined} onAction={onRetry} />;
}

export function Row({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center' }, style]}>{children}</View>;
}

export function Divider() {
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.line, marginVertical: space.md }} />;
}

const styles = StyleSheet.create({
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: radius.sm, borderWidth: 1.5 },
  btnText: { fontWeight: '700' },
  iconBtn: { padding: 6 },
  badge: { position: 'absolute', top: 0, right: 0, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: colors.accent, borderWidth: 1.5, borderColor: colors.white, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  badgeText: { color: colors.white, fontSize: 10, fontWeight: '800' },
  card: { backgroundColor: colors.white, borderRadius: radius.md, padding: space.lg, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, height: 34, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white },
  chipText: { color: colors.ink, fontWeight: '600', fontSize: 13 },
  tag: { alignSelf: 'flex-start', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  tagText: { color: colors.white, fontSize: 11, fontWeight: '800' },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.lg, marginBottom: space.md },
  sectionTitle: { fontSize: 18, lineHeight: 24, fontWeight: '800', color: colors.ink, letterSpacing: -0.2 },
  sectionAction: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  block: { backgroundColor: colors.white, paddingVertical: space.lg, marginTop: space.sm },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 3, alignSelf: 'flex-start', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  pillText: { fontSize: 11, fontWeight: '800' },
  label: { fontSize: 13, fontWeight: '600', color: colors.text, marginBottom: 6 },
  input: { height: 48, borderWidth: 1, borderColor: colors.line, borderRadius: radius.sm, paddingHorizontal: 12, fontSize: 15, color: colors.ink, backgroundColor: colors.white },
  error: { color: colors.danger, fontSize: 12, marginTop: 4 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xl, minHeight: 280 },
  emptyIcon: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
});
