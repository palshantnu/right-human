'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { TextField } from '@/components/forms/FormField';
import { Button } from '@/components/ui/Button';
import { ApiError, apiFetch } from '@/lib/api';
import { webApi } from '@/lib/client-api';
import type { ApiEnvelope } from '@/types/api';

export type Address = {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  state: string;
  city: string;
  area: string | null;
  landmark: string | null;
  pincode: number | string;
  address: string;
  type: string | null;
  is_default: boolean;
};

const EMPTY = { name: '', phone: '', email: '', pincode: '', state: '', city: '', area: '', landmark: '', address: '', type: 'Home', is_default: false, saturday_open: false, sunday_open: false };

/** Add / edit a saved address (UserController address_store / address_update). */
export function AddressForm({ initial, onSaved, onCancel }: { initial?: Address | null; onSaved: (a: Address) => void; onCancel?: () => void }) {
  const [form, setForm] = useState(() => (initial ? { ...EMPTY, ...initial, email: initial.email ?? '', area: initial.area ?? '', landmark: initial.landmark ?? '', pincode: String(initial.pincode ?? ''), type: initial.type ?? 'Home' } : EMPTY));
  const [states, setStates] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    apiFetch<ApiEnvelope<string[]>>('/api/web/states').then((r) => setStates(r.data)).catch(() => setStates([]));
  }, []);

  const set = (key: keyof typeof EMPTY) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value }));

  // 6-digit pincode → fill city and state (India Post data through our API); the customer can still change them
  const [pinInfo, setPinInfo] = useState<{ areas: string[]; note: string | null }>({ areas: [], note: null });
  const pin = String(form.pincode);
  useEffect(() => {
    if (!/^[1-9][0-9]{5}$/.test(pin)) {
      setPinInfo({ areas: [], note: null });
      return;
    }
    let live = true;
    apiFetch<ApiEnvelope<{ found: boolean; city: string | null; state: string | null; areas: string[] }>>(`/api/web/pincode/${pin}`)
      .then(({ data }) => {
        if (!live) return;
        if (!data.found) return setPinInfo({ areas: [], note: 'Pincode not found. Please type the city and state.' });
        setForm((f) => ({ ...f, city: data.city ?? f.city, state: data.state ?? f.state }));
        if (data.state) setStates((list) => (list.includes(data.state!) ? list : [...list, data.state!].sort()));
        setPinInfo({ areas: data.areas, note: null });
      })
      .catch(() => live && setPinInfo({ areas: [], note: null }));
    return () => {
      live = false;
    };
  }, [pin]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setMessage(null);
    const body = { ...form, email: form.email || undefined, area: form.area || undefined, landmark: form.landmark || undefined };
    try {
      const saved = initial
        ? await webApi<Address>(`/addresses/${initial.id}`, { method: 'PUT', body })
        : await webApi<Address>('/addresses', { method: 'POST', body });
      onSaved(saved);
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.errors);
        setMessage(Object.keys(err.errors).length ? null : err.message);
      } else setMessage('Could not save the address.');
    } finally {
      setBusy(false);
    }
  }

  const err = (k: string) => errors[k]?.[0];
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Full name" name="name" autoComplete="name" value={form.name} onChange={set('name')} error={err('name')} />
        <TextField label="Mobile number" name="phone" type="tel" inputMode="numeric" maxLength={10} autoComplete="tel-national" value={form.phone} onChange={set('phone')} error={err('phone')} />
        <TextField label="Email (optional)" name="email" type="email" autoComplete="email" value={form.email} onChange={set('email')} error={err('email')} />
        <TextField label="Pincode" name="pincode" inputMode="numeric" maxLength={6} autoComplete="postal-code" value={form.pincode} onChange={(e) => set('pincode')({ target: { value: e.target.value.replace(/\D/g, '') } })} error={err('pincode')} hint={pinInfo.note ?? (pinInfo.areas.length ? 'City and state filled from the pincode' : undefined)} />
        <div>
          <label htmlFor="state" className="block text-sm font-medium text-slate-700">State</label>
          <select id="state" name="state" value={form.state} onChange={set('state')} aria-invalid={Boolean(err('state'))} className="mt-1 block h-[42px] w-full rounded-md border border-slate-300 bg-white px-3 text-slate-900">
            <option value="">Select state</option>
            {states.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          {err('state') ? <p className="mt-1 text-sm text-red-600">{err('state')}</p> : null}
        </div>
        <TextField label="City" name="city" autoComplete="address-level2" value={form.city} onChange={set('city')} error={err('city')} />
        <TextField label="Area (optional)" name="area" list="rh-pin-areas" value={form.area} onChange={set('area')} error={err('area')} />
        <datalist id="rh-pin-areas">{pinInfo.areas.map((a) => <option key={a} value={a} />)}</datalist>
        <TextField label="Landmark (optional)" name="landmark" value={form.landmark} onChange={set('landmark')} error={err('landmark')} />
      </div>
      <TextField label="House no., building, street" name="address" autoComplete="street-address" value={form.address} onChange={set('address')} error={err('address')} />
      <div className="flex flex-wrap items-center gap-4 text-small">
        {(['Home', 'Office'] as const).map((t) => (
          <label key={t} className="flex items-center gap-2">
            <input type="radio" name="type" value={t} checked={form.type === t} onChange={set('type')} /> {t}
          </label>
        ))}
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={form.is_default} onChange={(e) => setForm((f) => ({ ...f, is_default: e.target.checked }))} /> Make default
        </label>
        {form.type === 'Office' ? (
          <>
            <label className="flex items-center gap-2"><input type="checkbox" checked={form.saturday_open} onChange={(e) => setForm((f) => ({ ...f, saturday_open: e.target.checked }))} /> Open Saturday</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={form.sunday_open} onChange={(e) => setForm((f) => ({ ...f, sunday_open: e.target.checked }))} /> Open Sunday</label>
          </>
        ) : null}
      </div>
      {message ? <p role="alert" className="text-small text-red-600">{message}</p> : null}
      <div className="flex gap-3">
        <Button type="submit" variant="primary" disabled={busy}>{busy ? 'Saving…' : 'Save address'}</Button>
        {onCancel ? <Button variant="ghost" onClick={onCancel}>Cancel</Button> : null}
      </div>
    </form>
  );
}
