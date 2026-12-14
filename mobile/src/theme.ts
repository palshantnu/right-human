/**
 * Right Human design tokens — same palette as the website (web/src/app/globals.css), taken from the logo:
 * primary = logo red-orange (#DC3C0A; #B5300A for text/buttons so white text stays readable),
 * accent = warm charcoal that pairs with it (main "Buy now" CTA, offer text).
 */
export const colors = {
  primary: '#b5300a', // primary-700
  primaryDark: '#8e270c', // primary-800
  primarySoft: '#fff3ed', // primary-50
  primaryLine: '#ffe2d4', // primary-100
  brand: '#dc3c0a', // logo colour (large shapes, badges)
  accent: '#2e2622', // accent-700
  accentDark: '#1d1714', // accent-800
  accentSoft: '#f7f4f2', // accent-50
  ink: '#1d1714',
  text: '#3f3632',
  muted: '#6b625d',
  line: '#ece6e2',
  surface: '#f2f2f5', // app background: cool light grey so white blocks stand out
  surfaceStrong: '#e9e9ee',
  well: '#f7f7f9', // image wells
  header: '#c2350c', // top bar / hero blocks
  headerDark: '#9a2a0b',
  white: '#ffffff',
  danger: '#b91c1c',
  dangerSoft: '#fef2f2',
  success: '#047857',
  successSoft: '#e7f6ee',
  deal: '#fff6e0', // deal-of-the-day block
  info: '#2563eb',
  infoSoft: '#eef4ff',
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
  shadowColor: '#1d1714',
  shadowOpacity: 0.07,
  shadowRadius: 8,
  shadowOffset: { width: 0, height: 2 },
  elevation: 2,
};

/** Bigger lift for sticky bars and floating buttons */
export const shadowUp = {
  shadowColor: '#1d1714',
  shadowOpacity: 0.1,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: -2 },
  elevation: 12,
};
