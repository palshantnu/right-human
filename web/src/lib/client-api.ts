'use client';

/** Authenticated calls from the browser to /api/web/*. A 401 logs the user out. */
import { ApiError, apiFetch } from '@/lib/api';
import { authStorage } from '@/lib/auth-client';
import type { ApiEnvelope } from '@/types/api';

type Options = { method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'; body?: unknown };

export async function webApi<T>(path: string, { method = 'GET', body }: Options = {}): Promise<T> {
  try {
    const res = await apiFetch<ApiEnvelope<T>>(`/api/web${path}`, { method, body, token: authStorage.get() });
    return res.data;
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      authStorage.clear();
      window.dispatchEvent(new Event('rh-auth-expired'));
    }
    throw err;
  }
}

/** multipart (member photos) */
export async function webUpload<T>(path: string, form: FormData): Promise<T> {
  const base = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000').replace(/\/+$/, '');
  const res = await fetch(`${base}/api/web${path}`, { method: 'POST', body: form, headers: { Authorization: `Bearer ${authStorage.get() ?? ''}`, Accept: 'application/json' } });
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(json?.message ?? 'Upload failed', res.status, json?.errors ?? {});
  return json.data as T;
}

export const loginUrl = (redirect?: string) => `/user/login${redirect ? `?redirect=${encodeURIComponent(redirect)}` : ''}`;
