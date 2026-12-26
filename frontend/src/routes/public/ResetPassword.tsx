import { Link } from '@tanstack/react-router';
import { useState, type FormEvent } from 'react';
import { Lock } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { IconInput } from '../../components/ui/IconInput';
import { authClient } from '../../lib/authClient';

export function ResetPassword() {
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const token = new URLSearchParams(window.location.search).get('token');

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    const form = new FormData(e.currentTarget);
    const newPassword = String(form.get('newPassword'));
    const confirmPassword = String(form.get('confirmPassword'));

    if (newPassword !== confirmPassword) {
      setLoading(false);
      return setMessage('Passwords do not match.');
    }

    const { error } = await authClient.resetPassword({ newPassword, token: token! });
    setLoading(false);
    if (error) return setMessage(error.message ?? 'Reset failed');
    window.location.assign('/login?reset=success');
  };

  if (!token) {
    return (
      <div className="bg-slate-50 min-h-[calc(100vh-140px)] flex items-center justify-center py-14 px-4">
        <div className="max-w-md w-full bg-white rounded-3xl shadow-xl shadow-slate-900/5 border border-slate-100 p-8 sm:p-10">
          <div className="mb-8 text-center">
            <h2 className="text-2xl font-extrabold text-[#0b1320]">Change Password</h2>
            <p className="mt-1.5 text-sm text-slate-500 mb-6">This reset link is invalid or has expired.</p>
          </div>
          <div className="space-y-3">
            <Button onClick={() => window.location.assign('/login')}>CHANGE PASSWORD</Button>
          </div>
          <div className="mt-8 pt-6 border-t border-slate-100 text-center">
            <Link
              to="/login"
              className="font-semibold text-[#b47d11] hover:text-[#0b1320] transition-colors underline"
            >
              Cancel Change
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
          <h2 className="text-2xl font-extrabold text-[#0b1320]">Change Password</h2>
          <p className="mt-1.5 text-sm text-slate-500 mb-6">
            Create a strong new password for your HBstudio account.
          </p>
        </div>

        <form onSubmit={submit} className="space-y-3">
          <IconInput
            label="New Password"
            name="newPassword"
            type="password"
            icon={Lock}
            placeholder="••••••••"
            autoComplete="new-password"
            passwordToggle
          />
          <IconInput
            label="Confirm Password"
            name="confirmPassword"
            type="password"
            icon={Lock}
            placeholder="••••••••"
            autoComplete="new-password"
            passwordToggle
          />
          <p role="alert" className="text-sm text-red-600">{message}</p>
          <Button type="submit" disabled={loading}>
            {loading ? 'Changing…' : 'CHANGE PASSWORD'}
          </Button>
        </form>

        <div className="mt-8 pt-6 border-t border-slate-100">
          <p className="text-sm text-slate-600 text-center">
            <Link
              to="/login"
              className="font-semibold text-[#b47d11] hover:text-[#0b1320] transition-colors underline"
            >
              Cancel Change
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}