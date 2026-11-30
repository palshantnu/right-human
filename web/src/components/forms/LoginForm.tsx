'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { TextField } from '@/components/forms/FormField';
import { endpoints } from '@/config/endpoints';
import { ApiError, apiFetch } from '@/lib/api';
import { authStorage } from '@/lib/auth-client';
import type { ApiEnvelope, LoginResponse, User, ValidationErrors } from '@/types/api';

export function LoginForm() {
  const [user, setUser] = useState<User | null>(null);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Restore an existing session.
  useEffect(() => {
    const token = authStorage.get();
    if (!token) return;
    apiFetch<ApiEnvelope<{ user: User }>>(endpoints.me, { token })
      .then((res) => setUser(res.data.user))
      .catch(() => authStorage.clear());
  }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    const identifier = data.identifier.trim();
    const body = identifier.includes('@')
      ? { email: identifier, password: data.password }
      : { phone: identifier, password: data.password };

    setLoading(true);
    setErrors({});
    setMessage(null);
    try {
      const res = await apiFetch<ApiEnvelope<LoginResponse>>(endpoints.login, { method: 'POST', body });
      authStorage.set(res.data.token);
      setUser(res.data.user);
    } catch (err) {
      if (err instanceof ApiError && err.status === 422) {
        setErrors({ identifier: [...(err.errors.email ?? []), ...(err.errors.phone ?? [])], password: err.errors.password ?? [] });
      }
      setMessage(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setLoading(false);
    }
  }

  async function logout() {
    const token = authStorage.get();
    authStorage.clear();
    setUser(null);
    if (token) await apiFetch(endpoints.logout, { method: 'POST', token }).catch(() => undefined);
  }

  if (user) {
    return (
      <div className="space-y-4">
        <p className="text-slate-700">
          You are signed in as <strong>{user.name}</strong>.
        </p>
        <button type="button" onClick={logout} className="rounded-md border border-slate-300 px-4 py-2 hover:bg-slate-50">
          Sign out
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <TextField
        label="Email or phone"
        name="identifier"
        autoComplete="username"
        required
        error={errors.identifier?.[0]}
      />
      <TextField
        label="Password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        error={errors.password?.[0]}
      />
      {message && !Object.keys(errors).length ? (
        <p role="alert" className="text-sm text-red-600">
          {message}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-md bg-brand-600 px-5 py-2.5 font-medium text-white hover:bg-brand-700 disabled:opacity-60"
      >
        {loading ? 'Signing in…' : 'Sign in'}
      </button>
    </form>
  );
}
