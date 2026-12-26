import { Link } from '@tanstack/react-router';
import { useState, type FormEvent } from 'react';
import { Mail } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { IconInput } from '../../components/ui/IconInput';
import { authClient } from '../../lib/authClient';

export function ForgotPassword() {
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    const email = String(new FormData(e.currentTarget).get('email'));
    const { error } = await authClient.requestPasswordReset({
      email,
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setLoading(false);
    if (error) return setMessage(error.message ?? 'Request failed');
    setSent(true);
  };

  if (sent) {
    return (
      <div className="bg-slate-50 min-h-[calc(100vh-140px)] flex items-center justify-center py-14 px-4">
        <div className="max-w-md w-full bg-white rounded-3xl shadow-xl shadow-slate-900/5 border border-slate-100 p-8 sm:p-10">
          <div className="mb-8 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#e5b93b]/20 text-[#0b1320] mx-auto mb-4">
              <Mail className="h-6 w-6" />
            </div>
            <h2 className="text-2xl font-extrabold text-[#0b1320]">Reset Password</h2>
            <p className="mt-1.5 text-sm text-slate-500 mb-6">
              We've sent a password reset link to your email. Open your inbox and click the link to create a new password.
            </p>
          </div>
          <div className="space-y-3">
            <Button onClick={() => window.location.assign('/login')}>CONFIRM</Button>
          </div>
          <div className="mt-8 pt-6 border-t border-slate-100 text-center">
            <Link
              to="/login"
              className="text-xs font-semibold text-slate-600 hover:text-[#0b1320] underline"
            >
              Back to Login
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 min-h-[calc(100vh-140px)] flex items-center justify-center py-14 px-4">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl shadow-slate-900/5 border border-slate-100 p-8 sm:p-10">
        <div className="mb-8">
          <h2 className="text-2xl font-extrabold text-[#0b1320]">Reset Password</h2>
          <p className="mt-1.5 text-sm text-slate-500 mb-6">
            Enter your registered email address and we'll send you a verification code to reset your password.
          </p>
        </div>

        <form onSubmit={submit} className="space-y-3">
          <IconInput label="Email" name="email" type="email" icon={Mail} placeholder="you@example.com" autoComplete="email" />
          <p role="alert" className="text-sm text-red-600">{message}</p>
          <Button type="submit" disabled={loading}>
            {loading ? 'Sending…' : 'SEND RESET CODE'}
          </Button>
        </form>

        <div className="mt-8 pt-6 border-t border-slate-100">
          <p className="text-sm text-slate-600 text-center">
            <Link
              to="/login"
              className="text-xs font-semibold text-slate-600 hover:text-[#0b1320] underline"
            >
              Back to Login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}