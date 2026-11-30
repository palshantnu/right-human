import type { Metadata } from 'next';
import { LoginForm } from '@/components/forms/LoginForm';
import { Container } from '@/components/ui/Container';
import { buildMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  // Login pages have no search value: noindex (follow) even in production.
  return buildMetadata({ title: 'Login', description: 'Sign in to your Right Human account.', path: '/login', noIndex: true });
}

export default function LoginPage() {
  return (
    <Container className="max-w-md py-16">
      <h1 className="text-3xl font-bold text-slate-900">Sign in</h1>
      <p className="mt-2 text-slate-600">Useee the email or phone number linked to your account.</p>
      <div className="mt-8 rounded-xl border border-slate-200 p-6 shadow-sm">
        <LoginForm />
      </div>
    </Container>
  );
}
