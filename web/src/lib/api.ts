/**
 * One API client for server and browser.
 *  - Server (RSC, generateMetadata, sitemap, ISR): API_INTERNAL_URL (http://localhost:5000),
 *    avoiding a public round trip; responses are cached with ISR (REVALIDATE_SECONDS).
 *  - Browser (client components): NEXT_PUBLIC_API_URL.
 */
import type { ApiEnvelope, ValidationErrors } from '@/types/api';

const isServer = typeof window === 'undefined';

export function apiBaseUrl(): string {
  const url = isServer
    ? process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL
    : process.env.NEXT_PUBLIC_API_URL;
  return (url || 'http://localhost:5000').replace(/\/+$/, '');
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly errors: ValidationErrors = {},
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type ApiFetchOptions = Omit<RequestInit, 'body'> & {
  body?: unknown;
  token?: string | null;
  /** Server only: ISR seconds (default REVALIDATE_SECONDS), or false to never revalidate. */
  revalidate?: number | false;
  /** Server only: cache tags for on-demand revalidation (revalidateTag). */
  tags?: string[];
  timeoutMs?: number;
};

export async function apiFetch<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const { body, token, revalidate, tags, timeoutMs = 10_000, headers, ...init } = options;
  const method = (init.method ?? (body !== undefined ? 'POST' : 'GET')).toUpperCase();

  const requestInit: RequestInit & { next?: { revalidate?: number | false; tags?: string[] } } = {
    ...init,
    method,
    headers: {
      Accept: 'application/json',
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal: init.signal ?? AbortSignal.timeout(timeoutMs),
  };

  if (isServer) {
    if (method === 'GET' && !token) {
      const defaultRevalidate = Number.parseInt(process.env.REVALIDATE_SECONDS ?? '', 10) || 300;
      requestInit.next = { revalidate: revalidate ?? defaultRevalidate, tags };
    } else {
      requestInit.cache = 'no-store';
    }
  }

  const response = await fetch(`${apiBaseUrl()}${path}`, requestInit);
  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(
      payload?.message ?? `Request failed with status ${response.status}`,
      response.status,
      payload?.errors ?? {},
    );
  }
  return payload as T;
}

/** Fetch and unwrap the { status, message, data } envelope. */
export async function apiGetData<T>(path: string, options?: ApiFetchOptions): Promise<T> {
  const envelope = await apiFetch<ApiEnvelope<T>>(path, options);
  return envelope.data;
}

/** Public URL for a file stored by the API ("blogs/a.jpg" → https://api.../storage/blogs/a.jpg). */
export function storageUrl(path?: string | null): string | null {
  if (!path) return null;
  if (/^https?:\/\//.test(path)) return path;
  const publicApi = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000').replace(/\/+$/, '');
  const clean = path.replace(/^\/+/, '').replace(/^storage\//, '');
  return `${publicApi}/storage/${clean}`;
}
