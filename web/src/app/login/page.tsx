import type { Metadata } from 'next';
import Link from 'next/link';
import { LogoMark } from '@/components/brand/Logo';
import { TextField } from '@/components/forms/FormField';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Container } from '@/components/ui/Container';
import { buildMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  // Login pages have no search value: noindex (follow) even in production.
  return buildMetadata({ title: 'Login', description: 'Sign in to your Right Human account.', path: '/login', noIndex: true });
}

/** STATIC MOCKUP (the API-wired form is components/forms/LoginForm.tsx). */
export default function LoginPage() {
  return (
    <Container className="flex max-w-md flex-col items-center py-12 md:py-16">
      <LogoMark className="h-12 w-12" />
      <h1 className="mt-4 text-h2 font-bold">Sign in to Right Human</h1>
      <p className="mt-1 text-center text-small text-slate-600">Use your mobile number or email to continue.</p>
      <Card className="mt-8 w-full">
        <form className="space-y-5">
          <TextField label="Mobile number or email" name="identifier" autoComplete="username" />
          <TextField label="Password" name="password" type="password" autoComplete="current-password" />
          <Button type="button" variant="primary" size="lg" fullWidth aria-disabled="true">
            Sign in
          </Button>
        </form>
        <p className="mt-5 text-center text-small text-slate-600">
          New to Right Human?{' '}
          <Link href="/contact" className="font-semibold text-primary-700 underline underline-offset-2">
            Contact us to create an account
          </Link>
        </p>
      </Card>
    </Container>
  );
}
