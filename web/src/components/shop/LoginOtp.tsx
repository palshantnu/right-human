'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Icon } from '@/components/icons/Icon';
import { useStore } from '@/components/providers/StoreProvider';
import { Button } from '@/components/ui/Button';
import { recordVisit, referralStore, visitorId } from '@/lib/referral-client';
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
  const [showCode, setShowCode] = useState(false);
  const [partnerCode, setPartnerCode] = useState('');
  const [wait, setWait] = useState(0);
  const otpRef = useRef<HTMLInputElement>(null);

  // "Resend OTP" unlocks after 30 seconds
  useEffect(() => {
    if (wait <= 0) return undefined;
    const id = window.setTimeout(() => setWait((w) => w - 1), 1000);
    return () => window.clearTimeout(id);
  }, [wait]);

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
      setOtp('');
      setWait(30);
      window.setTimeout(() => otpRef.current?.focus(), 50);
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
      // typed partner code: recorded as a visit (a partner link opened earlier still wins: first-touch)
      const typed = partnerCode.trim().toUpperCase();
      if (typed) {
        try {
          await recordVisit(typed, 'manual');
        } catch {
          setBusy(false);
          return setError('This partner code is not valid. Check it or leave it empty.');
        }
      }
      // ref_code + visitor_id: partner link(s) this browser opened; the API links only new customers
      const res = await apiFetch<ApiEnvelope<VerifyResponse>>('/api/web/auth/verify-otp', {
        method: 'POST',
        body: { mobile, otp, ref_code: referralStore.get() ?? (typed || null), visitor_id: visitorId() },
      });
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

  const mobileOk = /^[0-9]{10}$/.test(mobile);
  const errorBox = error ? (
    <p role="alert" className="flex items-start gap-2 rounded-xl bg-red-50 px-3 py-2.5 text-small text-red-700">
      <Icon name="shield" size={16} className="mt-0.5 shrink-0" />
      {error}
    </p>
  ) : null;

  return step === 'mobile' ? (
    <form onSubmit={send} noValidate className="space-y-4">
      <label htmlFor="login-mobile" className="block text-small font-semibold text-ink">
        Mobile number
      </label>
      <div className={`flex h-14 items-center overflow-hidden rounded-2xl border-2 bg-surface transition focus-within:border-primary-600 focus-within:bg-white ${mobileOk ? 'border-primary-600' : 'border-slate-200'}`}>
        <span className="flex h-full items-center gap-1.5 border-r border-slate-200 px-3.5 text-body font-semibold text-ink" translate="no">
          <span aria-hidden>🇮🇳</span>+91
        </span>
        <input
          id="login-mobile"
          name="mobile"
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          maxLength={10}
          autoFocus
          placeholder="10 digit number"
          value={mobile}
          onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
          aria-invalid={Boolean(error)}
          className="h-full min-w-0 flex-1 bg-transparent px-3 text-lg font-semibold tracking-wider text-ink placeholder:text-base placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 focus:outline-none"
        />
        {mobileOk && (
          <span className="pr-3.5 text-green-600">
            <Icon name="check" size={20} />
          </span>
        )}
      </div>
      {errorBox}
      <Button type="submit" variant="primary" size="lg" fullWidth disabled={busy || !mobileOk}>
        {busy ? 'Sending OTP…' : 'Get OTP'}
      </Button>
      <p className="flex items-center justify-center gap-1.5 text-caption text-slate-500">
        <Icon name="lock" size={13} /> New number? Your account is created automatically.
      </p>
    </form>
  ) : (
    <form onSubmit={verify} noValidate className="space-y-4">
      <p className="text-small text-slate-600">
        OTP sent to <strong className="text-ink" translate="no">+91 {mobile}</strong>{' '}
        <button type="button" className="font-semibold text-primary-700 hover:underline" onClick={() => { setStep('mobile'); setOtp(''); setError(null); }}>
          Change
        </button>
      </p>
      <div className="relative" onClick={() => otpRef.current?.focus()}>
        <label htmlFor="login-otp" className="sr-only">
          6 digit OTP
        </label>
        <input
          id="login-otp"
          ref={otpRef}
          name="otp"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          autoFocus
          value={otp}
          onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
          className="absolute inset-0 z-10 h-full w-full cursor-text opacity-0"
        />
        <div className="grid grid-cols-6 gap-2" aria-hidden translate="no">
          {Array.from({ length: 6 }, (_, i) => {
            const active = i === Math.min(otp.length, 5);
            return (
              <span
                key={i}
                className={`flex h-14 items-center justify-center rounded-xl border-2 text-xl font-bold text-ink transition ${
                  otp[i] ? 'border-primary-600 bg-primary-50' : active ? 'border-primary-600 bg-white ring-4 ring-primary-600/10' : 'border-slate-200 bg-surface'
                }`}
              >
                {otp[i] ?? ''}
              </span>
            );
          })}
        </div>
      </div>
      {showCode ? (
        <input
          aria-label="Partner code (optional)"
          name="partner_code"
          autoComplete="off"
          maxLength={32}
          placeholder="Partner code (optional)"
          value={partnerCode}
          onChange={(e) => setPartnerCode(e.target.value.replace(/[^A-Za-z0-9]/g, '').toUpperCase())}
          className="h-12 w-full rounded-xl border-2 border-slate-200 bg-surface px-3 font-semibold tracking-wider uppercase focus:border-primary-600 focus:bg-white focus:outline-none"
        />
      ) : (
        <button type="button" className="text-small font-semibold text-primary-700 hover:underline" onClick={() => setShowCode(true)}>
          Have a partner code?
        </button>
      )}
      {errorBox}
      <Button type="submit" variant="primary" size="lg" fullWidth disabled={busy || otp.length !== 6}>
        {busy ? 'Verifying…' : 'Verify & continue'}
      </Button>
      <p className="text-center text-small text-slate-500">
        {wait > 0 ? (
          <>
            Didn’t get it? Resend in <span className="font-semibold tabular-nums text-ink">0:{String(wait).padStart(2, '0')}</span>
          </>
        ) : (
          <button type="button" onClick={() => send()} disabled={busy} className="font-semibold text-primary-700 hover:underline disabled:opacity-50">
            Resend OTP
          </button>
        )}
      </p>
    </form>
  );
}
