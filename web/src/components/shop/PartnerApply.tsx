'use client';

import { useState, type FormEvent } from 'react';
import { TextField } from '@/components/forms/FormField';
import { Button } from '@/components/ui/Button';
import { ApiError, apiFetch } from '@/lib/api';

type Errors = Record<string, string[]>;

/**
 * Partner request form opened from a staff member's invite link. A personal invite (made for one
 * customer) pre-fills the name and only accepts that customer's mobile number.
 */
export function PartnerApply({ code, name = null, phoneHint = null }: { code: string; name?: string | null; phoneHint?: string | null }) {
  const [form, setForm] = useState({ name: name ?? '', phone: '', email: '', city: '', state: '', occupation: '', message: '' });
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState('');
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    try {
      const res = await apiFetch<{ message: string }>(`/api/web/referral/invite/${code}`, { method: 'POST', body: form });
      setDone(res.message);
    } catch (err) {
      const e2 = err as ApiError;
      setErrors(Object.keys(e2.errors ?? {}).length ? (e2.errors as Errors) : { form: [e2.message || 'Could not send. Please try again.'] });
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="rounded-2xl bg-emerald-50 p-6 text-center" role="status">
        <p className="text-h3 font-bold text-emerald-900">Request sent</p>
        <p className="mt-2 text-emerald-800">{done}</p>
      </div>
    );
  }
  const err = (k: string) => errors[k]?.[0];
  return (
    <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <TextField label="Full name" name="name" autoComplete="name" value={form.name} onChange={set('name')} error={err('name')} required />
      </div>
      <TextField label="Mobile number" name="phone" type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={10} value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value.replace(/\D/g, '') }))} error={err('phone')} hint={phoneHint ? `Use your number registered with Right Human (${phoneHint})` : undefined} required />
      <TextField label="Email (optional)" name="email" type="email" autoComplete="email" value={form.email} onChange={set('email')} error={err('email')} />
      <TextField label="City" name="city" autoComplete="address-level2" value={form.city} onChange={set('city')} error={err('city')} required />
      <TextField label="State (optional)" name="state" autoComplete="address-level1" value={form.state} onChange={set('state')} />
      <div className="sm:col-span-2">
        <TextField label="What do you do? (optional)" name="occupation" placeholder="e.g. shop owner, student, agent" value={form.occupation} onChange={set('occupation')} />
      </div>
      <label className="text-small font-medium text-slate-700 sm:col-span-2">
        Anything you want to tell us (optional)
        <textarea className="mt-1 block min-h-24 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-body focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600/20" maxLength={1000} value={form.message} onChange={set('message')} />
      </label>
      {err('form') ? <p className="text-small text-red-700 sm:col-span-2" role="alert">{err('form')}</p> : null}
      <div className="sm:col-span-2">
        <Button type="submit" size="lg" fullWidth disabled={busy}>
          {busy ? 'Sending…' : 'Send request'}
        </Button>
      </div>
    </form>
  );
}
