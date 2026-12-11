import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { Icon } from '@/components/icons/Icon';
import { LoginOtp } from '@/components/shop/LoginOtp';
import { LoginShowcase } from '@/components/shop/LoginShowcase';
import { buildMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({ title: 'Login', description: 'Sign in to Right Human with your mobile number.', path: '/user/login', noIndex: true });
}

/** Old URL /user/login (mobile OTP) */
export default function LoginPage() {
  return (
    <div className="bg-surface py-0 md:py-12">
      <div className="mx-auto w-full max-w-5xl md:px-6">
        <div className="grid overflow-hidden bg-white md:grid-cols-2 md:rounded-3xl md:shadow-card-hover">
          <LoginShowcase className="px-6 pt-8 pb-16 md:p-10 md:pb-10" />
          <div className="relative -mt-8 rounded-t-3xl bg-white px-6 pt-8 pb-10 md:mt-0 md:rounded-none md:p-10">
            <h1 className="text-h2 font-bold text-ink">Login or sign up</h1>
            <p className="mt-1 mb-7 text-small text-slate-600">We’ll send a one-time password (OTP) to your mobile number.</p>
            <Suspense fallback={null}>
              <LoginOtp />
            </Suspense>
            <div className="mt-8 flex items-center gap-2 rounded-2xl bg-surface p-3 text-caption text-slate-600">
              <Icon name="shield" size={18} className="shrink-0 text-primary-700" />
              <span>
                Secure login with OTP. By continuing you agree to our{' '}
                <Link href="/termsconditionss" className="font-semibold text-primary-700 hover:underline">Terms</Link> and{' '}
                <Link href="/privacypolicy" className="font-semibold text-primary-700 hover:underline">Privacy Policy</Link>.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
