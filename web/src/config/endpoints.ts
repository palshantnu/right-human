/**
 * API paths used by the website. Keep them identical to the old Laravel API routes.
 */
export const endpoints = {
  login: '/api/login',
  logout: '/api/logout',
  me: '/api/me',
  contact: '/api/contact',
  blogs: '/api/blogs',
  blog: (slug: string) => `/api/blogs/${encodeURIComponent(slug)}`,
} as const;
