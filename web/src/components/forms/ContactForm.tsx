'use client';

import { useState, type FormEvent } from 'react';
import { TextAreaField, TextField } from '@/components/forms/FormField';
import { endpoints } from '@/config/endpoints';
import { ApiError, apiFetch } from '@/lib/api';
import type { ApiEnvelope, ValidationErrors } from '@/types/api';

type Status = { kind: 'idle' | 'sending' | 'success' | 'error'; message?: string };

export function ContactForm() {
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const [errors, setErrors] = useState<ValidationErrors>({});

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>;

    // Honeypot: bots fill hidden fields, humans don't.
    if (data.website) return;
    delete data.website;

    setStatus({ kind: 'sending' });
    setErrors({});
    try {
      const res = await apiFetch<ApiEnvelope<null>>(endpoints.contact, { method: 'POST', body: data });
      form.reset();
      setStatus({ kind: 'success', message: res.message });
    } catch (err) {
      if (err instanceof ApiError && err.status === 422) setErrors(err.errors);
      setStatus({ kind: 'error', message: err instanceof Error ? err.message : 'Something went wrong.' });
    }
  }

  const fieldError = (name: string) => errors[name]?.[0];

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Name" name="name" autoComplete="name" required error={fieldError('name')} />
        <TextField label="Email" name="email" type="email" autoComplete="email" required error={fieldError('email')} />
        <TextField label="Phone (optional)" name="phone" type="tel" autoComplete="tel" error={fieldError('phone')} />
        <TextField label="Subject (optional)" name="subject" error={fieldError('subject')} />
      </div>
      <TextAreaField label="Message" name="message" rows={6} required error={fieldError('message')} />

      <div aria-hidden="true" className="hidden">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={status.kind === 'sending'}
          className="rounded-md bg-brand-600 px-5 py-2.5 font-medium text-white hover:bg-brand-700 disabled:opacity-60"
        >
          {status.kind === 'sending' ? 'Sending…' : 'Send message'}
        </button>
        <p role="status" aria-live="polite" className={status.kind === 'error' ? 'text-sm text-red-600' : 'text-sm text-green-700'}>
          {status.kind === 'success' || status.kind === 'error' ? status.message : null}
        </p>
      </div>
    </form>
  );
}
