'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { TextField } from '@/components/forms/FormField';
import { useStore } from '@/components/providers/StoreProvider';
import { Button } from '@/components/ui/Button';
import { referralStore } from '@/lib/referral-client';
import { ApiError, apiFetch } from '@/lib/api';
import type { ApiEnvelope } from '@/types/api';

type VerifyResponse = { token: string; user: { id: number; name: string | null; email: string | null; phone: string | null } };

/**
 * /user/login — mobile OTP login (new numbers get an account automatically, like the old site).
 * onSuccess: used by the 1-minute login gate, which keeps the visitor on the same page.
 */
export function LoginOtp({ onSuccess }: { onSuccess?: () => void } = {}) {
  const router = useRouter();
  const params = useSearchParams();
  const { login } = useStore();
  const [step, setStep] = useState<'mobile' | 'otp'>('mobile');
  const [mobile, setMobile] = useState('');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const redirectTo = (() => {
    const r = params.get('redirect');
    return r && r.startsWith('/') && !r.startsWith('//') ? r : '/';
  })();

  async function send(e?: FormEvent) {
    e?.preventDefault();
    setError(null);
    if (!/^[0-9]{10}$/.test(mobile)) return setError('Enter a valid 10 digit mobile number.');
    setBusy(true);
    try {
      await apiFetch('/api/web/auth/send-otp', { method: 'POST', body: { mobile } });
      setStep('otp');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not send OTP. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function verify(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!/^[0-9]{6}$/.test(otp)) return setError('Enter the 6 digit OTP.');
    setBusy(true);
    try {
      // ref_code: partner link the visitor came from (/r/{code}); the API links only new customers
      const res = await apiFetch<ApiEnvelope<VerifyResponse>>('/api/web/auth/verify-otp', { method: 'POST', body: { mobile, otp, ref_code: referralStore.get() } });
      referralStore.clear();
      login(res.data.token, res.data.user);
      if (onSuccess) onSuccess();
      else router.replace(redirectTo);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Login failed. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return step === 'mobile' ? (
    <form onSubmit={send} noValidate className="space-y-5">
      <TextField label="Mobile number" name="mobile" type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={10} value={mobile} onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))} error={error ?? undefined} />
      <Button type="submit" variant="primary" size="lg" fullWidth disabled={busy}>
        {busy ? 'Sending OTP…' : 'Send OTP'}
      </Button>
    </form>
  ) : (
    <form onSubmit={verify} noValidate className="space-y-5">
      <p className="text-small text-slate-600">
        Enter the 6 digit OTP sent to <strong>+91 {mobile}</strong>.{' '}
        <button type="button" className="font-semibold text-primary-700 underline" onClick={() => { setStep('mobile'); setOtp(''); }}>
          Change
        </button>
      </p>
      <TextField label="OTP" name="otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} error={error ?? undefined} />
      <Button type="submit" variant="primary" size="lg" fullWidth disabled={busy}>
        {busy ? 'Verifying…' : 'Verify & continue'}
      </Button>
      <button type="button" onClick={() => send()} disabled={busy} className="w-full text-small font-semibold text-primary-700 hover:underline disabled:opacity-50">
        Resend OTP
      </button>
    </form>
  );
}
