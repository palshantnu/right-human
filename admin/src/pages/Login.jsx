import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { Button } from '../components/ui/Button';
import { FormInput } from '../components/ui/FormInput';
import { useAuth } from '../context/AuthContext';
import { env } from '../config/env';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [form, setForm] = useState({ identifier: '', password: '' });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(params.get('expired') ? 'Your session has expired. Please sign in again.' : '');
  const [loading, setLoading] = useState(false);

  const onChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  async function onSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    setMessage('');
    const identifier = form.identifier.trim();
    const credentials = identifier.includes('@')
      ? { email: identifier, password: form.password }
      : { phone: identifier, password: form.password };
    try {
      await login(credentials);
      const next = params.get('next');
      navigate(next && next.startsWith('/') && !next.startsWith('//') ? next : '/', { replace: true });
    } catch (err) {
      setErrors({ identifier: err.errors?.email?.[0] ?? err.errors?.phone?.[0], password: err.errors?.password?.[0] });
      setMessage(err.status === 422 ? '' : err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm rounded-xl bg-white p-8 shadow-md">
        <h1 className="text-2xl font-bold text-slate-900">{env.appName}</h1>
        <p className="mt-1 text-sm text-slate-600">Sign in with an admin account.</p>
        <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
          <FormInput
            label="Email or phone"
            name="identifier"
            autoComplete="username"
            value={form.identifier}
            onChange={onChange}
            error={errors.identifier}
            required
          />
          <FormInput
            label="Password"
            name="password"
            type="password"
            autoComplete="current-password"
            value={form.password}
            onChange={onChange}
            error={errors.password}
            required
          />
          {message ? (
            <p role="alert" className="text-sm text-red-600">
              {message}
            </p>
          ) : null}
          <Button type="submit" loading={loading} className="w-full">
            Sign in
          </Button>
        </form>
      </div>
    </div>
  );
}
