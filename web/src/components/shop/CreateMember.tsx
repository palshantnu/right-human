'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { TextField } from '@/components/forms/FormField';
import { useStore } from '@/components/providers/StoreProvider';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { loginUrl, webUpload } from '@/lib/client-api';

/** /user/createmember (FrontendController@memberstore) */
export function CreateMember() {
  const router = useRouter();
  const { ready, loggedIn, notify } = useStore();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (ready && !loggedIn) router.replace(loginUrl('/user/createmember'));
  }, [ready, loggedIn, router]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await webUpload<{ referral_id: string }>('/account/members', new FormData(e.currentTarget));
      notify('success', `Member added successfully (${res.referral_id})`);
      router.push('/user/dashboard?tab=wallet');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="mx-auto max-w-2xl">
      <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2" encType="multipart/form-data">
        <TextField label="Full name" name="name" required />
        <TextField label="Mobile number" name="mobile" type="tel" inputMode="numeric" maxLength={10} pattern="[0-9]{10}" required />
        <TextField label="Email" name="email" type="email" required />
        <TextField label="Password" name="password" type="password" autoComplete="new-password" required />
        <TextField label="Age" name="age" inputMode="numeric" />
        <TextField label="Address" name="address" />
        <div>
          <label htmlFor="image" className="block text-sm font-medium text-slate-700">Photo</label>
          <input id="image" name="image" type="file" accept="image/*" required className="mt-1 block w-full text-small" />
        </div>
        <div>
          <label htmlFor="documentimage" className="block text-sm font-medium text-slate-700">ID document (optional)</label>
          <input id="documentimage" name="documentimage" type="file" accept="image/*,application/pdf" className="mt-1 block w-full text-small" />
        </div>
        {error ? <p role="alert" className="text-small text-red-600 sm:col-span-2">{error}</p> : null}
        <div className="sm:col-span-2"><Button type="submit" variant="primary" disabled={busy}>{busy ? 'Adding…' : 'Add member'}</Button></div>
      </form>
    </Card>
  );
}
