import { Link } from '@tanstack/react-router';
import { useState, type FormEvent } from 'react';
import { Mail, Lock } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { IconInput } from '../../components/ui/IconInput';
import { authClient } from '../../lib/authClient';
import { linkVisitor, trackVisit } from '../../lib/tracking';

export function Login() {
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    const f = Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string>;
    const { data, error } = await authClient.signIn.email({ email: f.email, password: f.password });
    setLoading(false);
    if (error) return setMessage(error.message ?? 'Login failed');
    const userId = (data as any)?.user?.id;
    if (userId) { linkVisitor(userId); trackVisit(userId); }
    const params = new URLSearchParams(window.location.search);
    const redirect = params.get('redirect') || '/products';
    window.location.assign(redirect);
  };

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-140px)] flex items-center justify-center py-14 px-4">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl shadow-slate-900/5 border border-slate-100 p-8 sm:p-10">
        <div className="mb-8">
          <h2 className="text-2xl font-extrabold text-[#0b1320]">Sign In</h2>
          <p className="mt-1.5 text-sm text-slate-500 mb-6">
            Welcome back to HBstudio. Enter your details to access your account.
          </p>
        </div>

        <form onSubmit={submit} className="space-y-3">
          <IconInput
            label="Email"
            name="email"
            type="email"
            icon={Mail}
            placeholder="you@example.com"
            autoComplete="email"
          />
          <IconInput
            label="Password"
            name="password"
            type="password"
            icon={Lock}
            placeholder="••••••••"
            autoComplete="current-password"
            passwordToggle
          />
          <div className="flex items-start">
            <Link
              to="/forgot-password"
              className="text-xs font-semibold text-[#b47d11] hover:text-[#0b1320] transition-colors"
            >
              Forgot Password?
            </Link>
          </div>
          <p role="alert" className="text-sm text-red-600">{message}</p>
          <Button type="submit" disabled={loading}>
            {loading ? 'Signing in…' : 'SIGN IN'}
          </Button>
        </form>

        <div className="mt-8 pt-6 border-t border-slate-100">
          <p className="text-sm text-slate-600 text-center">
            Don't have an Account?{' '}
            <Link
              to="/register"
              className="font-semibold text-[#b47d11] hover:text-[#0b1320] transition-colors underline"
            >
              Create Account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}