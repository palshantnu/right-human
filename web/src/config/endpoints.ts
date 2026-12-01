/**
 * API paths used by the website. Keep them identical to the old Laravel API routes.
 */
export const endpoints = {
  login: '/api/auth/login',
  logout: '/api/auth/logout',
  me: '/api/auth/me',
  // TODO(phase 2): old website contact form endpoint
  contact: '/api/contact-form',
  blogs: '/api/blogs',
  blog: (slug: string) => `/api/blogs/${encodeURIComponent(slug)}`,
} as const;
