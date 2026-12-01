/** All runtime configuration comes from Vite env vars (inlined at build time). */
export const env = {
  apiUrl: (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, ''),
  appName: 'Right Human Admin',
  /** Public website (deeplinks): VITE_WEBSITE_URL */
  websiteUrl: (import.meta.env.VITE_WEBSITE_URL || 'https://righthuman.in').replace(/\/+$/, ''),
};
