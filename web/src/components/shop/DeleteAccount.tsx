'use client';

import { useState } from 'react';
import { useStore } from '@/components/providers/StoreProvider';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { loginUrl, webApi } from '@/lib/client-api';

/** /userdeleteview — account deletion (required by Google Play). Only the signed-in user can delete their own account. */
export function DeleteAccount() {
  const { ready, loggedIn, logout, notify } = useStore();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!ready) return null;
  if (!loggedIn) {
    return (
      <Card className="mx-auto max-w-lg text-center">
        <p className="text-slate-700">Sign in with the mobile number of the account you want to delete.</p>
        <Button href={loginUrl('/userdeleteview')} variant="primary" className="mt-4">Sign in</Button>
      </Card>
    );
  }
  return (
    <Card className="mx-auto max-w-lg">
      <p className="text-slate-700">Deleting your account removes your access to orders, wallet and referrals. This cannot be undone from the website.</p>
      <label className="mt-4 flex items-center gap-2 text-small">
        <input type="checkbox" checked={confirm} onChange={(e) => setConfirm(e.target.checked)} /> I understand, delete my account
      </label>
      <Button
        variant="primary"
        className="mt-4 bg-red-600 hover:bg-red-700"
        disabled={!confirm || busy}
        onClick={async () => {
          setBusy(true);
          try {
            await webApi('/account', { method: 'DELETE' });
            notify('success', 'User successfully delete');
            logout();
          } catch (err) {
            notify('error', (err as Error).message);
            setBusy(false);
          }
        }}
      >
        Delete my account
      </Button>
    </Card>
  );
}
