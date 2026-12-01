/**
 * Axios instance:
 *  - attaches the JWT from storage to every request
 *  - on 401 (expired/invalid token) clears it and sends the user to /login
 *  - normalizes errors to { message, status, errors } (Laravel 422 shape)
 */
import axios from 'axios';
import { env } from '../config/env';
import { tokenStorage } from '../utils/tokenStorage';

export const api = axios.create({
  baseURL: env.apiUrl,
  timeout: 20000,
  headers: { Accept: 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = tokenStorage.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const isLoginRequest = error.config?.url?.includes('/api/auth/login');

    if (status === 401 && !isLoginRequest) {
      tokenStorage.clear();
      if (window.location.pathname !== '/login') {
        const next = encodeURIComponent(window.location.pathname + window.location.search);
        window.location.assign(`/login?expired=1&next=${next}`);
      }
    }

    return Promise.reject({
      status: status ?? 0,
      message: error.response?.data?.message ?? (status ? 'Request failed.' : 'Network error. Is the API running?'),
      errors: error.response?.data?.errors ?? {},
    });
  },
);

/** Unwrap the { status, message, data } envelope. */
export const unwrap = (response) => response.data.data;
