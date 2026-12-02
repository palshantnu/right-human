/** Right Human design tokens (same palette as the website, web/DESIGN.md). */
export const colors = {
  primary: '#0f5a46', // primary-700
  primaryDark: '#0a3b2f',
  primarySoft: '#eef8f4',
  primaryLine: '#cfe9de',
  accent: '#c2410c', // accent-700, offers + main CTAs
  accentDark: '#9a3412',
  accentSoft: '#fff7ed',
  ink: '#10231c',
  text: '#334155',
  muted: '#64748b',
  line: '#e2e8f0',
  surface: '#f5f8f6',
  surfaceStrong: '#e9f0ec',
  white: '#ffffff',
  danger: '#b91c1c',
  dangerSoft: '#fef2f2',
  success: '#047857',
  star: '#e8a400',
  whatsapp: '#075e54',
};

export const radius = { sm: 8, md: 12, lg: 16, xl: 24, pill: 999 };
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };

export const type = {
  h1: { fontSize: 26, lineHeight: 32, fontWeight: '800' as const, color: colors.ink },
  h2: { fontSize: 20, lineHeight: 26, fontWeight: '800' as const, color: colors.ink },
  h3: { fontSize: 16, lineHeight: 22, fontWeight: '700' as const, color: colors.ink },
  body: { fontSize: 15, lineHeight: 22, color: colors.text },
  small: { fontSize: 13, lineHeight: 18, color: colors.text },
  caption: { fontSize: 11, lineHeight: 15, color: colors.muted },
};

export const shadow = {
  shadowColor: '#0a3b2f',
  shadowOpacity: 0.08,
  shadowRadius: 10,
  shadowOffset: { width: 0, height: 3 },
  elevation: 2,
};
