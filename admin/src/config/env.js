/** All runtime configuration comes from Vite env vars (inlined at build time). */
export const env = {
  apiUrl: (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, ''),
  appName: 'Right Human Admin',
};
