import { api, unwrap } from './client';

export const authApi = {
  login: (credentials) => api.post('/api/login', credentials).then(unwrap),
  me: () => api.get('/api/me').then(unwrap),
  logout: () => api.post('/api/logout'),
};
