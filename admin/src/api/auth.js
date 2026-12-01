import { api, unwrap } from './client';

export const authApi = {
  login: (credentials) => api.post('/api/auth/login', credentials).then(unwrap),
  me: () => api.get('/api/auth/me').then(unwrap),
  logout: () => api.post('/api/auth/logout'),
};
