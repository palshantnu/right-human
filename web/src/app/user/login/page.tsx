import type { Metadata } from 'next';
import { Suspense } from 'react';
import { LogoMark } from '@/components/brand/Logo';
import { LoginOtp } from '@/components/shop/LoginOtp';
import { Card } from '@/components/ui/Card';
import { Container } from '@/components/ui/Container';
import { buildMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({ title: 'Login', description: 'Sign in to Right Human with your mobile number.', path: '/user/login', noIndex: true });
}

/** Old URL /user/login (mobile OTP) */
export default function LoginPage() {
  return (
    <Container className="flex max-w-md flex-col items-center py-12 md:py-16">
      <LogoMark className="h-12 w-12" />
      <h1 className="mt-4 text-h2 font-bold">Sign in to Right Human</h1>
      <p className="mt-1 text-center text-small text-slate-600">We’ll send a one-time password to your mobile number.</p>
      <Card className="mt-8 w-full">
        <Suspense fallback={null}>
          <LoginOtp />
        </Suspense>
      </Card>
    </Container>
  );
}
