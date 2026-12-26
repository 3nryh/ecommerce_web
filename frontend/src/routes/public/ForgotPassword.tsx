import { Link } from '@tanstack/react-router';
import { useState, type FormEvent } from 'react';
import { Mail, CheckCircle2 } from 'lucide-react';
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
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 mx-auto mb-4">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h2 className="text-2xl font-extrabold text-[#0b1320]">Reset Password</h2>
            <div className="mt-3 p-3 rounded-xl bg-emerald-50 border border-emerald-100">
              <p className="text-sm text-emerald-700 font-medium">
                Reset link sent! Please check your email inbox (and spam folder) for a link to set a new password.
              </p>
            </div>
          </div>
          <div className="space-y-3">
            <Button onClick={() => window.location.assign('/login')}>CONFIRM</Button>
          </div>
          <div className="mt-8 pt-6 border-t border-slate-100 text-center">
            <Link
              to="/login"
              className="font-semibold text-[#b47d11] hover:text-[#0b1320] transition-colors underline"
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
            Enter your registered email address and we'll send you a secure link to reset your password.
          </p>
        </div>

        <form onSubmit={submit} className="space-y-3">
          <IconInput label="Email" name="email" type="email" icon={Mail} placeholder="you@example.com" autoComplete="email" />
          <p role="alert" className="text-sm text-red-600">{message}</p>
          <Button type="submit" disabled={loading}>
            {loading ? 'Sending…' : 'SEND RESET LINK'}
          </Button>
        </form>

          <div className="mt-8 pt-6 border-t border-slate-100">
            <p className="text-sm text-slate-600 text-center">
              <Link
                to="/login"
                className="font-semibold text-[#b47d11] hover:text-[#0b1320] transition-colors underline"
              >
                Back to Login
              </Link>
            </p>
          </div>
      </div>
    </div>
  );
}